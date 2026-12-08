package com.assessment.studentmanagement;

import com.assessment.studentmanagement.dto.CourseRequest;
import com.assessment.studentmanagement.dto.CourseResponse;
import com.assessment.studentmanagement.dto.StudentRequest;
import com.assessment.studentmanagement.dto.StudentResponse;
import com.assessment.studentmanagement.repository.CourseRepository;
import com.assessment.studentmanagement.repository.StudentRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDate;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** End-to-end test of the REST API over real HTTP, using Spring's RestTemplate as the client. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class StudentManagementIntegrationTest {

    @LocalServerPort
    private int port;

    @Autowired
    private StudentRepository studentRepository;
    @Autowired
    private CourseRepository courseRepository;

    private final RestTemplate rest = new RestTemplate();
    private String baseUrl;

    @BeforeEach
    void setUp() {
        baseUrl = "http://localhost:" + port + "/api";
    }

    @AfterEach
    void cleanUp() {
        studentRepository.deleteAll();
        courseRepository.deleteAll();
    }

    @Test
    void fullStudentAndCourseLifecycle() {
        // create course
        ResponseEntity<CourseResponse> courseResp = rest.postForEntity(baseUrl + "/courses",
                new CourseRequest("cs101", "Intro to CS", "Basics", 4), CourseResponse.class);
        assertThat(courseResp.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        Long courseId = courseResp.getBody().id();
        assertThat(courseResp.getBody().code()).isEqualTo("CS101");

        // create student enrolled in that course
        StudentResponse student = rest.postForObject(baseUrl + "/students",
                new StudentRequest("Jane", "Doe", "jane@example.com", LocalDate.of(2001, 5, 5), Set.of(courseId)),
                StudentResponse.class);
        assertThat(student.courses()).extracting("id").containsExactly(courseId);

        // read
        CourseResponse course = rest.getForObject(baseUrl + "/courses/" + courseId, CourseResponse.class);
        assertThat(course.enrolledCount()).isEqualTo(1);

        // update
        rest.put(baseUrl + "/students/" + student.id(),
                new StudentRequest("Janet", "Doe", "jane@example.com", null, Set.of()));
        StudentResponse updated = rest.getForObject(baseUrl + "/students/" + student.id(), StudentResponse.class);
        assertThat(updated.firstName()).isEqualTo("Janet");
        assertThat(updated.courses()).isEmpty();

        // enroll via sub-resource, then delete course -> student is unenrolled
        rest.postForObject(baseUrl + "/students/" + student.id() + "/courses/" + courseId, null, StudentResponse.class);
        rest.delete(baseUrl + "/courses/" + courseId);
        assertThat(rest.getForObject(baseUrl + "/students/" + student.id(), StudentResponse.class).courses()).isEmpty();

        // delete student
        rest.delete(baseUrl + "/students/" + student.id());
        assertThatThrownBy(() -> rest.getForObject(baseUrl + "/students/" + student.id(), StudentResponse.class))
                .isInstanceOfSatisfying(HttpClientErrorException.class,
                        ex -> assertThat(ex.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
    }

    @Test
    void duplicateEmailReturnsConflict() {
        StudentRequest req = new StudentRequest("Jane", "Doe", "jane@example.com", null, null);
        rest.postForObject(baseUrl + "/students", req, StudentResponse.class);

        assertThatThrownBy(() -> rest.postForObject(baseUrl + "/students",
                new StudentRequest("Other", "Person", "JANE@example.com", null, null), StudentResponse.class))
                .isInstanceOfSatisfying(HttpClientErrorException.class, ex -> {
                    assertThat(ex.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
                    assertThat(ex.getResponseBodyAsString()).contains("already exists");
                });
    }

    @Test
    void unknownCourseRollsBackAndCreatesNothing() {
        assertThatThrownBy(() -> rest.postForObject(baseUrl + "/students",
                new StudentRequest("Jane", "Doe", "jane@example.com", null, Set.of(12345L)), StudentResponse.class))
                .isInstanceOfSatisfying(HttpClientErrorException.class,
                        ex -> assertThat(ex.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
        assertThat(studentRepository.count()).isZero();
    }
}
