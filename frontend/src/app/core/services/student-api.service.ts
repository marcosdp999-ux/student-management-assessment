import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../api.config';
import { Student, StudentRequest } from '../../models/models';

@Injectable({ providedIn: 'root' })
export class StudentApiService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_BASE_URL}/students`;

  getAll(): Observable<Student[]> {
    return this.http.get<Student[]>(this.url);
  }

  getById(id: number): Observable<Student> {
    return this.http.get<Student>(`${this.url}/${id}`);
  }

  create(body: StudentRequest): Observable<Student> {
    return this.http.post<Student>(this.url, body);
  }

  update(id: number, body: StudentRequest): Observable<Student> {
    return this.http.put<Student>(`${this.url}/${id}`, body);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  enroll(studentId: number, courseId: number): Observable<Student> {
    return this.http.post<Student>(`${this.url}/${studentId}/courses/${courseId}`, null);
  }

  unenroll(studentId: number, courseId: number): Observable<Student> {
    return this.http.delete<Student>(`${this.url}/${studentId}/courses/${courseId}`);
  }
}
