import { Component, OnInit, ViewChild, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDialog } from '@angular/material/dialog';
import Swal from 'sweetalert2';
import { BreadcrumbComponent } from '@shared/components/breadcrumb/breadcrumb.component';
import { AuthService } from '@core';
import { ProjectsService } from 'app/services/projects/projects.service';
import { AlertService } from 'app/services/alert/alert.service';
import { ModalAssignUsersProjectsComponent } from 'app/pages/modal-assign-users-projects/modal-assign-users-projects.component';

@Component({
  selector: 'app-projects-detail',
  imports: [
    BreadcrumbComponent,
    DatePipe,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    MatPaginatorModule,
    MatTableModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './projects-detail.component.html',
  styleUrl: './projects-detail.component.scss'
})
export class ProjectsDetailComponent implements OnInit {


  breadscrums = [
    {
      title: 'Detalle del proyecto',
      items: ['Proyectos'],
      active: 'Detalle',
    },
  ];

  projectId!: number;

  // Angular 22 trabaja sin zone.js ("zoneless"): los datos que llegan del backend
  // se guardan en signals para que la vista se actualice automáticamente.
  project = signal<any>(null);
  isLoading = signal(false);

  // Solo el administrador responsable del proyecto puede asignar o retirar usuarios.
  isProjectAdministrator = signal(false);
  displayedColumns = signal<string[]>(['name', 'email', 'role']);

  // table: usuarios asignados
  dataSource = new MatTableDataSource<any>([]);
  @ViewChild(MatPaginator, { static: true }) paginator!: MatPaginator;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly _projectsService: ProjectsService,
    private readonly _authService: AuthService,
    private readonly _alertService: AlertService,
    private readonly dialogModel: MatDialog
  ) { }

  ngOnInit(): void {
    // El id llega en la URL: /page/projects/:id
    this.projectId = Number(this.route.snapshot.paramMap.get('id'));
    this.getProjectById();
  }

  getProjectById(): void {
    this.isLoading.set(true);
    this._projectsService.getProjectById(this.projectId).subscribe({
      next: (response: any) => {
        const loggedUserId = this._authService.getAuthFromSessionStorage()?.id;
        const isAdministrator = Number(response.administrador_id) === Number(loggedUserId);

        this.isProjectAdministrator.set(isAdministrator);
        this.displayedColumns.set(isAdministrator
          ? ['name', 'email', 'role', 'action']
          : ['name', 'email', 'role']);

        this.project.set(response);
        this.dataSource.data = response.usuarios || [];
        this.dataSource.paginator = this.paginator;
        this.isLoading.set(false);
      },
      error: (error) => {
        this.isLoading.set(false);
        const errorMessage = error.error?.message || 'No fue posible cargar el proyecto';
        this._alertService.showNotification('snackbar-danger', errorMessage);
        // 403 (sin acceso) o 404 (no existe): se regresa a la lista
        this.goBack();
      }
    });
  }

  getRoleName(rol_id: number): string {
    switch (rol_id) {
      case 1:
        return 'Administrador';
      case 2:
        return 'Usuario';
      default:
        return 'Desconocido';
    }
  }

  openModalAssignUsers(): void {
    const dialogRef = this.dialogModel.open(ModalAssignUsersProjectsComponent, {
      minWidth: '300px',
      maxWidth: '1000px',
      width: '640px',
      disableClose: true,
      data: {
        projectId: this.projectId,
        projectName: this.project()?.nombre,
        // Se envían los ids ya asignados para no ofrecerlos otra vez
        assignedUserIds: this.dataSource.data.map((user: any) => user.id)
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.getProjectById();
      }
    });
  }

  removeUserFromProject(user: any): void {
    Swal.fire({
      title: '¿Retirar usuario?',
      text: `${user.nombre} dejará de participar en el proyecto "${this.project()?.nombre}".`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, retirar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#d33',
    }).then((result) => {
      if (!result.isConfirmed) {
        return;
      }

      this._projectsService.removeUserFromProject(this.projectId, user.id).subscribe({
        next: (response) => {
          this._alertService.showNotification('snackbar-success', response.message);
          this.getProjectById();
        },
        error: (error) => {
          const errorMessage = error.error?.message || 'Error al retirar el usuario';
          this._alertService.showNotification('snackbar-danger', errorMessage);
        }
      });
    });
  }

  goBack(): void {
    this.router.navigate(['/page/projects']);
  }

}
