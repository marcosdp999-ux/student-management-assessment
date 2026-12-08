package com.assessment.studentmanagement.controller;

import com.assessment.studentmanagement.dto.CourseSummary;
import com.assessment.studentmanagement.dto.StudentResponse;
import com.assessment.studentmanagement.exception.DuplicateResourceException;
import com.assessment.studentmanagement.exception.ResourceNotFoundException;
import com.assessment.studentmanagement.service.StudentService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDate;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(StudentController.class)
class StudentControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private StudentService studentService;

    private static final StudentResponse JANE = new StudentResponse(1L, "Jane", "Doe", "jane@example.com",
            LocalDate.of(2000, 1, 15), List.of(new CourseSummary(3L, "CS101", "Intro", 4)));

    @Test
    void getAll_returnsList() throws Exception {
        when(studentService.findAll()).thenReturn(List.of(JANE));

        mockMvc.perform(get("/api/students"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].email").value("jane@example.com"))
                .andExpect(jsonPath("$[0].dateOfBirth").value("2000-01-15"))
                .andExpect(jsonPath("$[0].courses[0].code").value("CS101"));
    }

    @Test
    void getById_notFound_returns404WithErrorBody() throws Exception {
        when(studentService.findById(99L)).thenThrow(ResourceNotFoundException.of("Student", 99L));

        mockMvc.perform(get("/api/students/99"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.message").value("Student with id 99 not found"))
                .andExpect(jsonPath("$.path").value("/api/students/99"));
    }

    @Test
    void getById_invalidId_returns400() throws Exception {
        mockMvc.perform(get("/api/students/abc"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void create_valid_returns201WithLocation() throws Exception {
        when(studentService.create(any())).thenReturn(JANE);

        mockMvc.perform(post("/api/students").contentType(MediaType.APPLICATION_JSON).content("""
                        {"firstName":"Jane","lastName":"Doe","email":"jane@example.com",
                         "dateOfBirth":"2000-01-15","courseIds":[3]}
                        """))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", "http://localhost/api/students/1"))
                .andExpect(jsonPath("$.id").value(1));
    }

    @Test
    void create_invalid_returns400WithFieldErrors() throws Exception {
        mockMvc.perform(post("/api/students").contentType(MediaType.APPLICATION_JSON).content("""
                        {"firstName":"","lastName":"Doe","email":"not-an-email","dateOfBirth":"2999-01-01"}
                        """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Validation failed"))
                .andExpect(jsonPath("$.fieldErrors.firstName").value("First name is required"))
                .andExpect(jsonPath("$.fieldErrors.email").value("Email must be a valid email address"))
                .andExpect(jsonPath("$.fieldErrors.dateOfBirth").value("Date of birth must be in the past"));
        verifyNoInteractions(studentService);
    }

    @Test
    void create_malformedJson_returns400() throws Exception {
        mockMvc.perform(post("/api/students").contentType(MediaType.APPLICATION_JSON).content("{oops"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Malformed request body"));
    }

    @Test
    void update_duplicateEmail_returns409() throws Exception {
        when(studentService.update(eq(1L), any()))
                .thenThrow(new DuplicateResourceException("email", "A student with email 'x@y.com' already exists"));

        mockMvc.perform(put("/api/students/1").contentType(MediaType.APPLICATION_JSON).content("""
                        {"firstName":"Jane","lastName":"Doe","email":"x@y.com"}
                        """))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.fieldErrors.email").exists());
    }

    @Test
    void delete_returns204() throws Exception {
        mockMvc.perform(delete("/api/students/1")).andExpect(status().isNoContent());
        verify(studentService).delete(1L);
    }

    @Test
    void enroll_returnsUpdatedStudent() throws Exception {
        when(studentService.enroll(1L, 3L)).thenReturn(JANE);

        mockMvc.perform(post("/api/students/1/courses/3"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.courses[0].id").value(3));
    }

    @Test
    void cors_allowsDevServerOnAnyLocalhostPort() throws Exception {
        when(studentService.create(any())).thenReturn(JANE);

        mockMvc.perform(post("/api/students")
                        .header("Origin", "http://localhost:52065")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"firstName":"Jane","lastName":"Doe","email":"jane@example.com"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:52065"));

        mockMvc.perform(options("/api/students")
                        .header("Origin", "http://localhost:4200")
                        .header("Access-Control-Request-Method", "PUT"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:4200"));
    }

    @Test
    void cors_rejectsForeignOrigin() throws Exception {
        mockMvc.perform(post("/api/students")
                        .header("Origin", "https://evil.example.com")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"firstName":"Jane","lastName":"Doe","email":"jane@example.com"}
                                """))
                .andExpect(status().isForbidden());
        verifyNoInteractions(studentService);
    }

    @Test
    void unexpectedError_returns500WithoutLeakingDetails() throws Exception {
        when(studentService.findAll()).thenThrow(new IllegalStateException("db password is hunter2"));

        mockMvc.perform(get("/api/students"))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.message").value("An unexpected error occurred"));
    }
}
