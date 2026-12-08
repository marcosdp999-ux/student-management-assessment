package com.assessment.studentmanagement.dto;

import java.util.List;

public record CourseResponse(
        Long id,
        String code,
        String title,
        String description,
        Integer credits,
        int enrolledCount,
        List<StudentSummary> students) {
}
