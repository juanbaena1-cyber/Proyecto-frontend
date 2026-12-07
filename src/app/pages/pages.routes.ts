import { Route } from "@angular/router";
import { UsersComponent } from "./users/users.component";
import { ProjectsComponent } from "./projects/projects.component";
import { ProjectsDetailComponent } from "./projects-detail/projects-detail.component";
import { AdminGuard } from "@core/guard/admin.guard";

export const PAGES_ROUTE: Route[] = [
  {
    path: "users",
    component: UsersComponent,
    canActivate: [AdminGuard]
  },
  {
    // Administrador: gestiona sus proyectos. Usuario: consulta los proyectos en los que participa.
    path: "projects",
    component: ProjectsComponent
  },
  {
    // El backend valida que solo el administrador del proyecto o sus participantes puedan verlo.
    path: "projects/:id",
    component: ProjectsDetailComponent
  },
]
