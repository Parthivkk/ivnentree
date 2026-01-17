from rest_framework import serializers
from .models import Project, ProjectUser, ProjectPart

class ProjectSerializer(serializers.ModelSerializer):
    pk = serializers.IntegerField(source='id', read_only=True)

    class Meta:
        model = Project
        fields = '__all__'

class ProjectUserSerializer(serializers.ModelSerializer):
    pk = serializers.IntegerField(source='id', read_only=True)
    user_detail = serializers.StringRelatedField(source='user', read_only=True)

    class Meta:
        model = ProjectUser
        fields = ['pk', 'id', 'project', 'user', 'user_detail']

from part.models import Part
from part.serializers import PartBriefSerializer

class ProjectPartSerializer(serializers.ModelSerializer):
    pk = serializers.IntegerField(source='id', read_only=True)

    project_detail = serializers.StringRelatedField(
        source='project',
        read_only=True
    )

    # ✅ ADD THIS
    part_detail = PartBriefSerializer(
        source='part',
        read_only=True
    )

    class Meta:
        model = ProjectPart
        fields = [
            'pk',
            'id',
            'project',
            'project_detail',
            'part',
            'part_detail',   # ✅ IMPORTANT
        ]

