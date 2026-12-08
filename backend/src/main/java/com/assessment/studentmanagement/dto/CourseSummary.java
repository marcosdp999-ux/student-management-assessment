package com.assessment.studentmanagement.dto;

/** Lightweight course view embedded in a student response. */
public record CourseSummary(Long id, String code, String title, Integer credits) {
}
