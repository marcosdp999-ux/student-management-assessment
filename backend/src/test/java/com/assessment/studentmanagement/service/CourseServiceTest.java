package com.assessment.studentmanagement.service;

import com.assessment.studentmanagement.dto.CourseRequest;
import com.assessment.studentmanagement.dto.CourseResponse;
import com.assessment.studentmanagement.exception.DuplicateResourceException;
import com.assessment.studentmanagement.exception.ResourceNotFoundException;
import com.assessment.studentmanagement.model.Course;
import com.assessment.studentmanagement.model.Student;
import com.assessment.studentmanagement.repository.CourseRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CourseServiceTest {

    @Mock
    private CourseRepository courseRepository;
    @InjectMocks
    private CourseService courseService;

    @Test
    void create_uppercasesCodeAndBlankDescriptionBecomesNull() {
        when(courseRepository.existsByCodeIgnoreCase("CS101")).thenReturn(false);
        when(courseRepository.save(any(Course.class))).thenAnswer(inv -> {
            Course c = inv.getArgument(0);
            c.setId(1L);
            return c;
        });

        CourseResponse result = courseService.create(new CourseRequest(" cs101 ", " Intro ", "  ", 4));

        assertThat(result.id()).isEqualTo(1L);
        assertThat(result.code()).isEqualTo("CS101");
        assertThat(result.title()).isEqualTo("Intro");
        assertThat(result.description()).isNull();
        assertThat(result.enrolledCount()).isZero();
    }

    @Test
    void create_rejectsDuplicateCode() {
        when(courseRepository.existsByCodeIgnoreCase("CS101")).thenReturn(true);

        assertThatThrownBy(() -> courseService.create(new CourseRequest("cs101", "Intro", null, 4)))
                .isInstanceOf(DuplicateResourceException.class)
                .satisfies(ex -> assertThat(((DuplicateResourceException) ex).getField()).isEqualTo("code"));
        verify(courseRepository, never()).save(any());
    }

    @Test
    void update_changesFields() {
        Course existing = new Course("CS101", "Old", null, 3);
        existing.setId(1L);
        when(courseRepository.findById(1L)).thenReturn(Optional.of(existing));
        when(courseRepository.existsByCodeIgnoreCaseAndIdNot("CS102", 1L)).thenReturn(false);
        when(courseRepository.save(existing)).thenReturn(existing);

        CourseResponse result = courseService.update(1L, new CourseRequest("CS102", "New", "Desc", 5));

        assertThat(result.code()).isEqualTo("CS102");
        assertThat(result.title()).isEqualTo("New");
        assertThat(result.credits()).isEqualTo(5);
    }

    @Test
    void update_throwsWhenMissing() {
        when(courseRepository.findById(9L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> courseService.update(9L, new CourseRequest("CS1", "T", null, 1)))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void delete_unenrollsStudentsFirst() {
        Course course = new Course("CS101", "Intro", null, 3);
        course.setId(1L);
        Student s = new Student("A", "B", "a@b.com", null);
        s.enroll(course);
        when(courseRepository.findById(1L)).thenReturn(Optional.of(course));

        courseService.delete(1L);

        assertThat(s.getCourses()).isEmpty();
        verify(courseRepository).delete(course);
    }

    @Test
    void findAll_mapsEnrolledCount() {
        Course course = new Course("CS101", "Intro", null, 3);
        new Student("A", "B", "a@b.com", null).enroll(course);
        when(courseRepository.findAllByOrderByCodeAsc()).thenReturn(List.of(course));

        assertThat(courseService.findAll()).singleElement()
                .satisfies(c -> assertThat(c.enrolledCount()).isEqualTo(1));
    }
}
