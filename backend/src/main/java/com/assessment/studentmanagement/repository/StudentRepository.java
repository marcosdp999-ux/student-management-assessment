package com.assessment.studentmanagement.repository;

import com.assessment.studentmanagement.model.Student;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface StudentRepository extends JpaRepository<Student, Long> {

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCaseAndIdNot(String email, Long id);

    /** Loads students together with their courses in one query (avoids N+1). */
    @EntityGraph(attributePaths = "courses")
    List<Student> findAllByOrderByLastNameAscFirstNameAsc();
}
