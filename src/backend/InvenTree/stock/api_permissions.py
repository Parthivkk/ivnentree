from rest_framework import generics, permissions, filters
from .permissions import StockPermission
from .serializers import StockPermissionSerializer


class StockPermissionListCreateAPI(generics.ListCreateAPIView):
    queryset = StockPermission.objects.all()
    serializer_class = StockPermissionSerializer
    permission_classes = [permissions.IsAdminUser]

    filter_backends = [filters.SearchFilter, filters.OrderingFilter]

    search_fields = [
        "user__username",
        "user__first_name",
        "user__last_name",
        "location__name",
        "location__pathstring",
    ]

    ordering_fields = [
        "user__username",
        "location__name",
        "can_view",
        "can_edit",
        "can_delete",
    ]

    ordering = ["user__username"]

    ordering_field_map = {
        "user_display": "user__username",
        "location_display": "location__name"
    }

    def filter_queryset(self, queryset):
        queryset = super().filter_queryset(queryset)

        ordering = self.request.query_params.get("ordering")

        if ordering:
            mapped_ordering = []
            for field in ordering.split(','):
                descending = field.startswith('-')
                clean_field = field.lstrip('-')

                mapped_field = self.ordering_field_map.get(clean_field, clean_field)
                if descending:
                    mapped_field = f"-{mapped_field}"

                mapped_ordering.append(mapped_field)

            queryset = queryset.order_by(*mapped_ordering)

        return queryset

class StockPermissionDetailAPI(generics.RetrieveUpdateDestroyAPIView):
    queryset = StockPermission.objects.all()
    serializer_class = StockPermissionSerializer
    permission_classes = [permissions.IsAdminUser]
