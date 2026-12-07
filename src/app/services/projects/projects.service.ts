import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { URL_SERVICIOS } from '@core/models/config';
import { Observable, map } from 'rxjs';

// Servicio que centraliza todas las peticiones HTTP del módulo de proyectos.
// Los componentes nunca llaman al backend directamente: siempre pasan por aquí.
// El token JWT lo agrega automáticamente el JwtInterceptor.
@Injectable({
  providedIn: 'root'
})
export class ProjectsService {

  urlBaseServices: string = URL_SERVICIOS;

  constructor(private readonly http: HttpClient) { }

  // ---------------------------------------------------------------------------
  // CRUD de proyectos
  // ---------------------------------------------------------------------------

  // Crea un proyecto. El backend deja como responsable al administrador del token.
  createProject(projectData: any): Observable<any> {
    const endpoint = `${this.urlBaseServices}/api/v1/projects/create`;
    return this.http.post<any>(endpoint, projectData);
  }

  // El backend decide según el rol del token:
  // - Administrador: los proyectos que administra.
  // - Usuario: los proyectos en los que participa.
  getAllProjects(): Observable<any[]> {
    const endpoint = `${this.urlBaseServices}/api/v1/projects`;
    return this.http.get<any>(endpoint).pipe(map((response) => response.projects || []));
  }

  // Detalle de un proyecto con su administrador y sus usuarios asignados.
  getProjectById(projectId: number): Observable<any> {
    const endpoint = `${this.urlBaseServices}/api/v1/projects/${projectId}`;
    return this.http.get<any>(endpoint).pipe(map((response) => response.project));
  }

  updateProject(projectId: number, projectData: any): Observable<any> {
    const endpoint = `${this.urlBaseServices}/api/v1/projects/update/${projectId}`;
    return this.http.put<any>(endpoint, projectData);
  }

  deleteProject(projectId: number): Observable<any> {
    const endpoint = `${this.urlBaseServices}/api/v1/projects/delete/${projectId}`;
    return this.http.delete<any>(endpoint);
  }

  // ---------------------------------------------------------------------------
  // Usuarios asignados a un proyecto
  // ---------------------------------------------------------------------------

  // Asigna uno o varios usuarios a la vez. usuarioIds: [3, 4, 5]
  assignUsersToProject(projectId: number, usuarioIds: number[]): Observable<any> {
    const endpoint = `${this.urlBaseServices}/api/v1/projects/${projectId}/users`;
    return this.http.post<any>(endpoint, { usuario_ids: usuarioIds });
  }

  removeUserFromProject(projectId: number, usuarioId: number): Observable<any> {
    const endpoint = `${this.urlBaseServices}/api/v1/projects/${projectId}/users/${usuarioId}`;
    return this.http.delete<any>(endpoint);
  }

}
