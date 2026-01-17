from django.db import models
from django.contrib.auth import get_user_model
from django.urls import reverse

from part.models import Part

User = get_user_model()


class Project(models.Model):
    """
    Project model
    """

    STATUS_CHOICES = [
        ('draft', 'Draft'),
        ('active', 'Active'),
        ('completed', 'Completed'),
        ('archived', 'Archived'),
    ]

    name = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True)

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='draft'
    )

    # ✅ CONNECT THROUGH MODELS
    users = models.ManyToManyField(
        User,
        through='ProjectUser',
        related_name='projects',
        blank=True
    )

    parts = models.ManyToManyField(
        Part,
        through='ProjectPart',
        related_name='projects',
        blank=True
    )

    created = models.DateTimeField(auto_now_add=True)
    updated = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return self.name

    @classmethod
    def get_api_url(cls, pk=None):
        """
        Return API URL for this model
        Works for both instance + class-level calls (OPTIONS-safe)
        """
        if pk is None:
            return reverse('api-project-list')

        return reverse('api-project-detail', kwargs={'pk': pk})

class ProjectUser(models.Model):
    """
    Through model: Project ↔ User
    """

    project = models.ForeignKey(
        Project,
        on_delete=models.CASCADE,
        related_name='project_users'
    )

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='user_projects'
    )

    class Meta:
        unique_together = ('project', 'user')

    def __str__(self):
        return f"{self.project} - {self.user}"


class ProjectPart(models.Model):
    """
    Through model: Project ↔ Part
    """

    project = models.ForeignKey(
        Project,
        on_delete=models.CASCADE,
        related_name='project_parts'
    )

    part = models.ForeignKey(
        Part,
        on_delete=models.CASCADE,
        related_name='part_projects'
    )

    class Meta:
        unique_together = ('project', 'part')

    def __str__(self):
        return f"{self.project} - {self.part}"
