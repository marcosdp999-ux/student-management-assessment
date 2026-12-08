package com.assessment.studentmanagement.dto;

import com.assessment.studentmanagement.model.Course;
import com.assessment.studentmanagement.model.Student;

import java.util.Comparator;
import java.util.List;

/** Maps entities to API responses. Must be called inside a transaction (lazy collections). */
public final class DtoMapper {

    private DtoMapper() {
    }

    public static StudentResponse toResponse(Student s) {
        List<CourseSummary> courses = s.getCourses().stream()
                .sorted(Comparator.comparing(Course::getCode))
                .map(c -> new CourseSummary(c.getId(), c.getCode(), c.getTitle(), c.getCredits()))
                .toList();
        return new StudentResponse(s.getId(), s.getFirstName(), s.getLastName(), s.getEmail(),
                s.getDateOfBirth(), courses);
    }

    public static CourseResponse toResponse(Course c) {
        List<StudentSummary> students = c.getStudents().stream()
                .sorted(Comparator.comparing(Student::getLastName).thenComparing(Student::getFirstName))
                .map(s -> new StudentSummary(s.getId(), s.getFirstName(), s.getLastName(), s.getEmail()))
                .toList();
        return new CourseResponse(c.getId(), c.getCode(), c.getTitle(), c.getDescription(),
                c.getCredits(), students.size(), students);
    }
}
