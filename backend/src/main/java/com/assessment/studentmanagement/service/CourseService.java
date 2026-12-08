package com.assessment.studentmanagement.service;

import com.assessment.studentmanagement.dto.CourseRequest;
import com.assessment.studentmanagement.dto.CourseResponse;
import com.assessment.studentmanagement.dto.DtoMapper;
import com.assessment.studentmanagement.exception.DuplicateResourceException;
import com.assessment.studentmanagement.exception.ResourceNotFoundException;
import com.assessment.studentmanagement.model.Course;
import com.assessment.studentmanagement.model.Student;
import com.assessment.studentmanagement.repository.CourseRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;

@Service
@Transactional
public class CourseService {

    //Wrote by myself

    private final CourseRepository courseRepository;

    public CourseService(CourseRepository courseRepository) {
        this.courseRepository = courseRepository;
    }

    @Transactional(readOnly = true)
    public List<CourseResponse> findAll() {
        return courseRepository.findAllByOrderByCodeAsc().stream()
                .map(DtoMapper::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public CourseResponse findById(Long id) {
        return DtoMapper.toResponse(getCourse(id));
    }

    public CourseResponse create(CourseRequest request) {
        String code = normalizeCode(request.code());
        if (courseRepository.existsByCodeIgnoreCase(code)) {
            throw duplicateCode(code);
        }
        Course course = new Course(code, request.title().trim(), trimToNull(request.description()),
                request.credits());
        return DtoMapper.toResponse(courseRepository.save(course));
    }

    public CourseResponse update(Long id, CourseRequest request) {
        Course course = getCourse(id);
        String code = normalizeCode(request.code());
        if (courseRepository.existsByCodeIgnoreCaseAndIdNot(code, id)) {
            throw duplicateCode(code);
        }
        course.setCode(code);
        course.setTitle(request.title().trim());
        course.setDescription(trimToNull(request.description()));
        course.setCredits(request.credits());
        return DtoMapper.toResponse(courseRepository.save(course));
    }

    public void delete(Long id) {
        Course course = getCourse(id);
        for (Student student : new HashSet<>(course.getStudents())) {
            student.unenroll(course);
        }
        courseRepository.delete(course);
    }

    private Course getCourse(Long id) {
        return courseRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("Course", id));
    }

    private static String normalizeCode(String code) {
        return code.trim().toUpperCase();
    }

    private static String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private static DuplicateResourceException duplicateCode(String code) {
        return new DuplicateResourceException("code", "A course with code '" + code + "' already exists");
    }
}
