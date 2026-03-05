from django.db import models
from django.contrib.auth.models import User, Group
from django.db.models import Q
from rest_framework.exceptions import PermissionDenied

from stock.models import StockItem, StockLocation


class StockPermission(models.Model):
    """Row-level permission for stock items OR locations (recursive)."""

    user = models.ForeignKey(User, on_delete=models.CASCADE, null=True, blank=True)
    group = models.ForeignKey(Group, on_delete=models.CASCADE, null=True, blank=True)

    stock_item = models.ForeignKey(StockItem, on_delete=models.CASCADE, null=True, blank=True)
    location = models.ForeignKey(StockLocation, on_delete=models.CASCADE, null=True, blank=True)

    can_view = models.BooleanField(default=True)
    can_edit = models.BooleanField(default=False)
    can_delete = models.BooleanField(default=False)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["user", "group", "stock_item", "location"],
                name="unique_stock_permission_row"
            )
        ]

    def clean(self):
        """Ensure at least one target is selected (item OR location)."""
        if not self.stock_item and not self.location:
            raise ValidationError("You must assign either a Stock Item or a Stock Location.")

        if self.user is None and self.group is None:
            raise ValidationError("Permission must apply to a User or a Group.")

    def save(self, *args, **kwargs):
        self.clean()
        super().save(*args, **kwargs)

    def __str__(self):
        target = self.stock_item or self.location
        owner = self.user or self.group
        return f"[Stock Permission] {owner} → {target}"

# -----------------------------------------------------------
# STOCK QUERYSET FILTER
# -----------------------------------------------------------

from django.db.models import Q
from .permissions import StockPermission
from stock.models import StockItem, StockLocation

def filter_stock_queryset(queryset, user):
    """Filter stock items based on final location-based visibility rules."""

    if user.is_superuser:
        return queryset

    # Only include stock items where the location is allowed
    allowed_locations = [
        loc.id for loc in StockLocation.objects.all()
        if can_view_location(user, loc)
    ]

    return queryset.filter(location_id__in=allowed_locations)
# -----------------------------------------------------------
# EDIT / DELETE CHECKS
# -----------------------------------------------------------

def get_child_locations(location):
    """Return this location and all nested children."""
    if not location:
        return StockLocation.objects.none()

    return StockLocation.objects.filter(pathstring__startswith=location.pathstring)

def has_stock_edit_permission(user, stock_item):
    """Check whether user can EDIT a stock item based on direct or inherited permissions."""

    if user.is_superuser:
        return True

    # ---- Check direct stock-item permission ----
    direct = StockPermission.objects.filter(
        Q(user=user) | Q(group__in=user.groups.all()),
        stock_item=stock_item,
        can_edit=True
    ).exists()

    if direct:
        return True

    # ---- Check inherited location permission ----
    inherited = StockPermission.objects.filter(
        Q(user=user) | Q(group__in=user.groups.all()),
        location__isnull=False,
        can_edit=True,
        location__in=get_child_locations(stock_item.location)
    ).exists()

    return inherited


def check_edit_permission(user, stock_item):
    """Throw error if user cannot edit."""
    if has_stock_edit_permission(user, stock_item):
        return True

    raise PermissionDenied("❌ You do not have permission to edit this stock item.")



def has_stock_delete_permission(user, stock_item):
    """Check delete permission (same logic as edit)."""

    if user.is_superuser:
        return True

    direct = StockPermission.objects.filter(
        Q(user=user) | Q(group__in=user.groups.all()),
        stock_item=stock_item,
        can_delete=True
    ).exists()

    if direct:
        return True

    inherited = StockPermission.objects.filter(
        Q(user=user) | Q(group__in=user.groups.all()),
        location__in=get_child_locations(stock_item.location),
        can_delete=True
    ).exists()

    return inherited


def check_delete_permission(user, stock_item):
    """Throw error if user cannot delete."""
    if has_stock_delete_permission(user, stock_item):
        return True

    raise PermissionDenied("❌ You do not have permission to delete this stock item.")

def get_allowed_locations(user):
    """Return all allowed locations including nested children."""

    if user.is_superuser:
        return StockLocation.objects.all()

    # Locations assigned to user/group
    perm_qs = StockPermission.objects.filter(
        Q(user=user) | Q(group__in=user.groups.all()),
        location__isnull=False,
        can_view=True,
    )

    allowed = StockLocation.objects.none()

    for perm in perm_qs:
        allowed |= get_child_locations(perm.location)

    return allowed.distinct()

from django.db.models import Q

def location_is_restricted(location):
    """Returns TRUE if this location or its parents have a restriction entry."""
    if not location:
        return False

    current = location
    while current:
        if StockPermission.objects.filter(location=current).exists():
            return True
        current = current.parent
    
    return False

def user_has_location_access(user, location):
    """Returns True only if the user is explicitly assigned permission for the location (or parent)."""

    if user.is_superuser:
        return True

    if not location:
        return False

    current = location
    while current:
        if StockPermission.objects.filter(user=user, location=current, can_view=True).exists():
            return True
        current = current.parent

    return False

def get_location_allowed_users(location):
    """Return all users (including inherited permissions from parent locations)."""
    
    if not location:
        return []

    # Get location and all parents (for permission inheritance)
    locations_to_check = []
    current = location
    while current:
        locations_to_check.append(current)
        current = current.parent
    
    perms = StockPermission.objects.filter(
        location__in=locations_to_check,
        can_view=True,
        user__isnull=False
    ).values_list("user_id", flat=True)

    return set(perms)

def can_view_location(user, location):
    """
    PUBLIC DEFAULT MODE:

    - If location NOT in StockPermission -> public for all users
    - If location IS in StockPermission -> only assigned user/group can see
    - Parent permissions apply to children (inheritance)
    """

    if user.is_superuser:
        return True

    if not location:
        return False

    # Get all restricted locations (registered in permissions table)
    restricted_ids = set(
        StockPermission.objects.filter(location__isnull=False)
        .values_list("location_id", flat=True)
    )

    # Check if location or parent is inside restricted zone
    curr = location
    restricted_root = None
    while curr:
        if curr.id in restricted_ids:
            restricted_root = curr
            break
        curr = curr.parent

    # If location is NOT restricted -> public
    if restricted_root is None:
        return True

    # Location IS restricted, now check if user is allowed
    curr = location
    while curr:
        if StockPermission.objects.filter(
            Q(user=user) | Q(group__in=user.groups.all()),
            location=curr,
            can_view=True
        ).exists():
            return True
        curr = curr.parent

    # Restricted and user not assigned
    return False
