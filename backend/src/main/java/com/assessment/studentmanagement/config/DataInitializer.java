package com.assessment.studentmanagement.config;

import com.assessment.studentmanagement.model.Course;
import com.assessment.studentmanagement.model.Student;
import com.assessment.studentmanagement.repository.CourseRepository;
import com.assessment.studentmanagement.repository.StudentRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

/** Inserts sample data on first start (when the database is empty). */
@Component
@ConditionalOnProperty(name = "app.seed-data", havingValue = "true")
public class DataInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final StudentRepository studentRepository;
    private final CourseRepository courseRepository;

    public DataInitializer(StudentRepository studentRepository, CourseRepository courseRepository) {
        this.studentRepository = studentRepository;
        this.courseRepository = courseRepository;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (studentRepository.count() > 0 || courseRepository.count() > 0) {
            return;
        }
        List<Course> courses = courseRepository.saveAll(List.of(
                new Course("CS101", "Introduction to Programming", "Fundamentals of programming using Java.", 4),
                new Course("CS201", "Data Structures", "Lists, trees, graphs and hash tables.", 4),
                new Course("MATH150", "Calculus I", "Limits, derivatives and integrals.", 3),
                new Course("ENG110", "Academic Writing", "Writing clear, well-argued essays.", 2),
                new Course("WEB220", "Web Development", "Building SPAs with Angular and REST APIs.", 3)));

        Student alice = new Student("Alice", "Johnson", "alice.johnson@example.com", LocalDate.of(2002, 3, 14));
        Student bob = new Student("Bob", "Smith", "bob.smith@example.com", LocalDate.of(2001, 7, 2));
        Student carla = new Student("Carla", "Diaz", "carla.diaz@example.com", LocalDate.of(2003, 11, 23));
        alice.enroll(courses.get(0));
        alice.enroll(courses.get(2));
        bob.enroll(courses.get(1));
        bob.enroll(courses.get(4));
        carla.enroll(courses.get(0));
        carla.enroll(courses.get(3));
        studentRepository.saveAll(List.of(alice, bob, carla));
        log.info("Seeded {} courses and 3 students", courses.size());
    }
}
