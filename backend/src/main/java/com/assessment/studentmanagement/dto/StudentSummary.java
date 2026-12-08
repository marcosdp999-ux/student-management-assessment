package com.assessment.studentmanagement.dto;

/** Lightweight student view embedded in a course response. */
public record StudentSummary(Long id, String firstName, String lastName, String email) {
}
