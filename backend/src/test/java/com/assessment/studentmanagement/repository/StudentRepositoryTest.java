package com.assessment.studentmanagement.repository;

import com.assessment.studentmanagement.model.Course;
import com.assessment.studentmanagement.model.Student;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.dao.DataIntegrityViolationException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@DataJpaTest
class StudentRepositoryTest {

    @Autowired
    private StudentRepository studentRepository;
    @Autowired
    private CourseRepository courseRepository;

    @Test
    void emailChecksAreCaseInsensitive() {
        Student saved = studentRepository.save(new Student("Jane", "Doe", "jane@example.com", null));

        assertThat(studentRepository.existsByEmailIgnoreCase("JANE@example.com")).isTrue();
        assertThat(studentRepository.existsByEmailIgnoreCaseAndIdNot("jane@example.com", saved.getId())).isFalse();
        assertThat(studentRepository.existsByEmailIgnoreCaseAndIdNot("jane@example.com", saved.getId() + 1)).isTrue();
    }

    @Test
    void uniqueEmailIsEnforcedByDatabase() {
        studentRepository.saveAndFlush(new Student("Jane", "Doe", "jane@example.com", null));

        assertThatThrownBy(() -> studentRepository.saveAndFlush(new Student("J", "D", "jane@example.com", null)))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void manyToManyEnrollmentIsPersisted() {
        Course course = courseRepository.save(new Course("CS101", "Intro", null, 4));
        Student student = new Student("Jane", "Doe", "jane@example.com", null);
        student.enroll(course);
        studentRepository.saveAndFlush(student);

        assertThat(studentRepository.findAllByOrderByLastNameAscFirstNameAsc())
                .singleElement()
                .satisfies(s -> assertThat(s.getCourses()).extracting(Course::getCode).containsExactly("CS101"));
        assertThat(courseRepository.existsByCodeIgnoreCase("cs101")).isTrue();
    }
}
