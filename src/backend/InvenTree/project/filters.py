import django_filters as filters
from .models import Project, ProjectUser, ProjectPart


class ProjectFilter(filters.FilterSet):
    part = filters.NumberFilter(
        field_name='project_parts__part',
        label='Part'
    )

    class Meta:
        model = Project
        fields = {
            'name': ['icontains'],
            'status': ['exact'],
            'users': ['exact'],
        }


class ProjectUserFilter(filters.FilterSet):
    class Meta:
        model = ProjectUser
        fields = {
            'project': ['exact'],
            'user': ['exact'],
        }


class ProjectPartFilter(filters.FilterSet):
    class Meta:
        model = ProjectPart
        fields = {
            'project': ['exact'],
            'part': ['exact'],
        }
