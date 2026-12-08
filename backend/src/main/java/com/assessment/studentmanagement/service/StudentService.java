package com.assessment.studentmanagement.service;

import com.assessment.studentmanagement.dto.DtoMapper;
import com.assessment.studentmanagement.dto.StudentRequest;
import com.assessment.studentmanagement.dto.StudentResponse;
import com.assessment.studentmanagement.exception.DuplicateResourceException;
import com.assessment.studentmanagement.exception.ResourceNotFoundException;
import com.assessment.studentmanagement.model.Course;
import com.assessment.studentmanagement.model.Student;
import com.assessment.studentmanagement.repository.CourseRepository;
import com.assessment.studentmanagement.repository.StudentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@Transactional
public class StudentService {

    //Wrote by myself

    private final StudentRepository studentRepository;
    private final CourseRepository courseRepository;

    public StudentService(StudentRepository studentRepository, CourseRepository courseRepository) {
        this.studentRepository = studentRepository;
        this.courseRepository = courseRepository;
    }

    @Transactional(readOnly = true)
    public List<StudentResponse> findAll() {
        return studentRepository.findAllByOrderByLastNameAscFirstNameAsc().stream()
                .map(DtoMapper::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public StudentResponse findById(Long id) {
        return DtoMapper.toResponse(getStudent(id));
    }

    public StudentResponse create(StudentRequest request) {
        String email = normalizeEmail(request.email());
        if (studentRepository.existsByEmailIgnoreCase(email)) {
            throw duplicateEmail(email);
        }
        Student student = new Student(request.firstName().trim(), request.lastName().trim(), email,
                request.dateOfBirth());
        if (request.courseIds() != null) {
            syncCourses(student, request.courseIds());
        }
        return DtoMapper.toResponse(studentRepository.save(student));
    }

    public StudentResponse update(Long id, StudentRequest request) {
        Student student = getStudent(id);
        String email = normalizeEmail(request.email());
        if (studentRepository.existsByEmailIgnoreCaseAndIdNot(email, id)) {
            throw duplicateEmail(email);
        }
        student.setFirstName(request.firstName().trim());
        student.setLastName(request.lastName().trim());
        student.setEmail(email);
        student.setDateOfBirth(request.dateOfBirth());
        if (request.courseIds() != null) {
            syncCourses(student, request.courseIds());
        }
        return DtoMapper.toResponse(studentRepository.save(student));
    }

    public void delete(Long id) {
        Student student = getStudent(id);
        new HashSet<>(student.getCourses()).forEach(student::unenroll);
        studentRepository.delete(student);
    }

    public StudentResponse enroll(Long studentId, Long courseId) {
        Student student = getStudent(studentId);
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> ResourceNotFoundException.of("Course", courseId));
        student.enroll(course);
        return DtoMapper.toResponse(student);
    }

    public StudentResponse unenroll(Long studentId, Long courseId) {
        Student student = getStudent(studentId);
        Course course = student.getCourses().stream()
                .filter(c -> c.getId().equals(courseId))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Student " + studentId + " is not enrolled in course " + courseId));
        student.unenroll(course);
        return DtoMapper.toResponse(student);
    }

    private void syncCourses(Student student, Set<Long> courseIds) {
        List<Course> requested = courseRepository.findAllById(courseIds);
        if (requested.size() != courseIds.size()) {
            Set<Long> found = requested.stream().map(Course::getId).collect(Collectors.toSet());
            Set<Long> missing = new HashSet<>(courseIds);
            missing.removeAll(found);
            throw new ResourceNotFoundException("Course(s) not found: " + missing);
        }
        Set<Long> keep = new HashSet<>(courseIds);
        new HashSet<>(student.getCourses()).stream()
                .filter(c -> !keep.contains(c.getId()))
                .forEach(student::unenroll);
        requested.forEach(student::enroll);
    }

    private Student getStudent(Long id) {
        return studentRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("Student", id));
    }

    private static String normalizeEmail(String email) {
        return email.trim().toLowerCase();
    }

    private static DuplicateResourceException duplicateEmail(String email) {
        return new DuplicateResourceException("email", "A student with email '" + email + "' already exists");
    }
}
