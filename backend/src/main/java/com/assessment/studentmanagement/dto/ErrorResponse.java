package com.assessment.studentmanagement.dto;

import java.time.Instant;
import java.util.Map;

/** Uniform error body returned by every failing endpoint. */
public record ErrorResponse(
        Instant timestamp,
        int status,
        String error,
        String message,
        String path,
        Map<String, String> fieldErrors) {
}
