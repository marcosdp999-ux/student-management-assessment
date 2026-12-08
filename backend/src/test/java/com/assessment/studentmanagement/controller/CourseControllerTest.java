package com.assessment.studentmanagement.controller;

import com.assessment.studentmanagement.dto.CourseResponse;
import com.assessment.studentmanagement.exception.ResourceNotFoundException;
import com.assessment.studentmanagement.service.CourseService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(CourseController.class)
class CourseControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private CourseService courseService;

    private static final CourseResponse CS101 = new CourseResponse(1L, "CS101", "Intro", null, 4, 0, List.of());

    @Test
    void getAll_returnsList() throws Exception {
        when(courseService.findAll()).thenReturn(List.of(CS101));

        mockMvc.perform(get("/api/courses"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].code").value("CS101"))
                .andExpect(jsonPath("$[0].enrolledCount").value(0));
    }

    @Test
    void create_valid_returns201() throws Exception {
        when(courseService.create(any())).thenReturn(CS101);

        mockMvc.perform(post("/api/courses").contentType(MediaType.APPLICATION_JSON).content("""
                        {"code":"CS101","title":"Intro","credits":4}
                        """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(1));
    }

    @Test
    void create_invalid_returns400WithFieldErrors() throws Exception {
        mockMvc.perform(post("/api/courses").contentType(MediaType.APPLICATION_JSON).content("""
                        {"code":"bad code!","title":"","credits":42}
                        """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.code").exists())
                .andExpect(jsonPath("$.fieldErrors.title").value("Title is required"))
                .andExpect(jsonPath("$.fieldErrors.credits").value("Credits must be at most 10"));
        verifyNoInteractions(courseService);
    }

    @Test
    void delete_missing_returns404() throws Exception {
        doThrow(ResourceNotFoundException.of("Course", 5L)).when(courseService).delete(5L);

        mockMvc.perform(delete("/api/courses/5"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Course with id 5 not found"));
    }
}
