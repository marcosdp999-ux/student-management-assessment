package com.assessment.studentmanagement.repository;

import com.assessment.studentmanagement.model.Course;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CourseRepository extends JpaRepository<Course, Long> {

    boolean existsByCodeIgnoreCase(String code);

    boolean existsByCodeIgnoreCaseAndIdNot(String code, Long id);

    /** Loads courses together with their students in one query (avoids N+1). */
    @EntityGraph(attributePaths = "students")
    List<Course> findAllByOrderByCodeAsc();
}
