package com.assessment.studentmanagement.service;

import com.assessment.studentmanagement.dto.StudentRequest;
import com.assessment.studentmanagement.dto.StudentResponse;
import com.assessment.studentmanagement.exception.DuplicateResourceException;
import com.assessment.studentmanagement.exception.ResourceNotFoundException;
import com.assessment.studentmanagement.model.Course;
import com.assessment.studentmanagement.model.Student;
import com.assessment.studentmanagement.repository.CourseRepository;
import com.assessment.studentmanagement.repository.StudentRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class StudentServiceTest {

    @Mock
    private StudentRepository studentRepository;
    @Mock
    private CourseRepository courseRepository;
    @InjectMocks
    private StudentService studentService;

    private static Course course(long id, String code) {
        Course c = new Course(code, code + " title", null, 3);
        c.setId(id);
        return c;
    }

    private static Student student(long id) {
        Student s = new Student("Jane", "Doe", "jane@example.com", LocalDate.of(2000, 1, 1));
        s.setId(id);
        return s;
    }

    @Test
    void create_normalizesInputAndEnrollsCourses() {
        Course cs101 = course(1, "CS101");
        when(studentRepository.existsByEmailIgnoreCase("jane@example.com")).thenReturn(false);
        when(courseRepository.findAllById(Set.of(1L))).thenReturn(List.of(cs101));
        when(studentRepository.save(any(Student.class))).thenAnswer(inv -> {
            Student s = inv.getArgument(0);
            s.setId(10L);
            return s;
        });

        StudentResponse result = studentService.create(
                new StudentRequest(" Jane ", "Doe", " JANE@Example.com ", LocalDate.of(2000, 1, 1), Set.of(1L)));

        assertThat(result.id()).isEqualTo(10L);
        assertThat(result.firstName()).isEqualTo("Jane");
        assertThat(result.email()).isEqualTo("jane@example.com");
        assertThat(result.courses()).extracting("code").containsExactly("CS101");
        assertThat(cs101.getStudents()).hasSize(1);
    }

    @Test
    void create_rejectsDuplicateEmail() {
        when(studentRepository.existsByEmailIgnoreCase("jane@example.com")).thenReturn(true);

        assertThatThrownBy(() -> studentService.create(
                new StudentRequest("Jane", "Doe", "jane@example.com", null, null)))
                .isInstanceOf(DuplicateResourceException.class)
                .hasMessageContaining("jane@example.com");
        verify(studentRepository, never()).save(any());
    }

    @Test
    void create_failsWhenCourseDoesNotExist() {
        when(studentRepository.existsByEmailIgnoreCase(any())).thenReturn(false);
        when(courseRepository.findAllById(Set.of(1L, 99L))).thenReturn(List.of(course(1, "CS101")));

        assertThatThrownBy(() -> studentService.create(
                new StudentRequest("Jane", "Doe", "jane@example.com", null, Set.of(1L, 99L))))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("99");
        verify(studentRepository, never()).save(any());
    }

    @Test
    void update_replacesEnrollments() {
        Student existing = student(5);
        Course oldCourse = course(1, "CS101");
        Course newCourse = course(2, "CS201");
        existing.enroll(oldCourse);
        when(studentRepository.findById(5L)).thenReturn(Optional.of(existing));
        when(studentRepository.existsByEmailIgnoreCaseAndIdNot("jane@example.com", 5L)).thenReturn(false);
        when(courseRepository.findAllById(Set.of(2L))).thenReturn(List.of(newCourse));
        when(studentRepository.save(existing)).thenReturn(existing);

        StudentResponse result = studentService.update(5L,
                new StudentRequest("Janet", "Doe", "jane@example.com", null, Set.of(2L)));

        assertThat(result.firstName()).isEqualTo("Janet");
        assertThat(result.courses()).extracting("code").containsExactly("CS201");
        assertThat(oldCourse.getStudents()).isEmpty();
        assertThat(newCourse.getStudents()).containsExactly(existing);
    }

    @Test
    void update_keepsEnrollmentsWhenCourseIdsNull() {
        Student existing = student(5);
        existing.enroll(course(1, "CS101"));
        when(studentRepository.findById(5L)).thenReturn(Optional.of(existing));
        when(studentRepository.save(existing)).thenReturn(existing);

        StudentResponse result = studentService.update(5L,
                new StudentRequest("Jane", "Doe", "jane@example.com", null, null));

        assertThat(result.courses()).hasSize(1);
        verifyNoInteractions(courseRepository);
    }

    @Test
    void update_rejectsEmailUsedByAnotherStudent() {
        when(studentRepository.findById(5L)).thenReturn(Optional.of(student(5)));
        when(studentRepository.existsByEmailIgnoreCaseAndIdNot("taken@example.com", 5L)).thenReturn(true);

        assertThatThrownBy(() -> studentService.update(5L,
                new StudentRequest("Jane", "Doe", "taken@example.com", null, null)))
                .isInstanceOf(DuplicateResourceException.class);
    }

    @Test
    void findById_throwsWhenMissing() {
        when(studentRepository.findById(42L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> studentService.findById(42L))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Student with id 42 not found");
    }

    @Test
    void delete_unenrollsThenDeletes() {
        Student existing = student(5);
        Course c = course(1, "CS101");
        existing.enroll(c);
        when(studentRepository.findById(5L)).thenReturn(Optional.of(existing));

        studentService.delete(5L);

        assertThat(c.getStudents()).isEmpty();
        verify(studentRepository).delete(existing);
    }

    @Test
    void enrollAndUnenroll() {
        Student existing = student(5);
        Course c = course(1, "CS101");
        when(studentRepository.findById(5L)).thenReturn(Optional.of(existing));
        when(courseRepository.findById(1L)).thenReturn(Optional.of(c));

        assertThat(studentService.enroll(5L, 1L).courses()).hasSize(1);
        assertThat(studentService.unenroll(5L, 1L).courses()).isEmpty();
        assertThat(c.getStudents()).isEmpty();
    }

    @Test
    void unenroll_failsWhenNotEnrolled() {
        when(studentRepository.findById(5L)).thenReturn(Optional.of(student(5)));

        assertThatThrownBy(() -> studentService.unenroll(5L, 1L))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("not enrolled");
    }
}
