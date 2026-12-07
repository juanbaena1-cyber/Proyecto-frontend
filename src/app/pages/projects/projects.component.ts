import { Component, OnInit, ViewChild, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDialog } from '@angular/material/dialog';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import Swal from 'sweetalert2';
import { BreadcrumbComponent } from '@shared/components/breadcrumb/breadcrumb.component';
import { AuthService } from '@core';
import { ROLES } from 'app/shared/models/enums';
import { ProjectsService } from 'app/services/projects/projects.service';
import { AlertService } from 'app/services/alert/alert.service';
import { ModalCreateProjectComponent } from 'app/pages/modal-create-project/modal-create-project.component';

@Component({
  selector: 'app-projects',
  imports: [
    BreadcrumbComponent,
    DatePipe,
    MatFormFieldModule,
    MatInputModule,
    MatTooltipModule,
    ReactiveFormsModule,
    MatIconModule,
    MatPaginatorModule,
    MatButtonModule,
    MatTableModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './projects.component.html',
  styleUrl: './projects.component.scss'
})
export class ProjectsComponent implements OnInit {

  displayedColumns: string[] = [
    'name',
    'description',
    'administrator',
    'creationDate',
    'action'
  ];

  breadscrums = [
    {
      title: 'Gestión de proyectos',
      items: [],
      active: 'Datos básicos',
    },
  ];

  // table
  dataSource = new MatTableDataSource<any>([]);
  @ViewChild(MatPaginator, { static: true }) paginator!: MatPaginator;

  // search
  projectFormSearchFilter!: FormGroup;
  projectsList: any[] = [];

  // Angular 22 trabaja sin zone.js ("zoneless"): los valores que cambian después de una
  // petición HTTP se guardan en signals para que la vista se actualice automáticamente.
  isLoading = signal(false);

  // El administrador gestiona sus proyectos; el usuario solo consulta en los que participa.
  isAdmin = false;

  constructor(
    private readonly _formBuilder: FormBuilder,
    private readonly _projectsService: ProjectsService,
    private readonly _authService: AuthService,
    private readonly _alertService: AlertService,
    private readonly dialogModel: MatDialog,
    private readonly router: Router
  ) { }

  ngOnInit(): void {
    this.isAdmin = this._authService.getRoleInfoByToken()?.roleId === ROLES.ADMIN;

    if (!this.isAdmin) {
      this.breadscrums[0].title = 'Mis proyectos';
    }

    this.createProjectFormSearchFilter();
    this.configureTableFilter();
    this.getProjects();
    this.handleProjectFilterChange();
  }

  private createProjectFormSearchFilter() {
    this.projectFormSearchFilter = this._formBuilder.group({
      name: ['']
    });
  }

  // El backend no filtra proyectos, así que el filtro se hace sobre la tabla (por nombre o descripción).
  private configureTableFilter() {
    this.dataSource.filterPredicate = (project: any, filter: string) => {
      const name = (project.nombre || '').toLowerCase();
      const description = (project.descripcion || '').toLowerCase();
      return name.includes(filter) || description.includes(filter);
    };
  }

  private handleProjectFilterChange() {
    this.projectFormSearchFilter.controls['name'].valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe((value: string) => {
      this.dataSource.filter = (value || '').trim().toLowerCase();
      this.dataSource.paginator?.firstPage();
    });
  }

  getProjects(): void {
    this.isLoading.set(true);

    this._projectsService.getAllProjects().subscribe({
      next: (projects: any[]) => {
        this.projectsList = projects;
        this.dataSource.data = projects;
        this.dataSource.paginator = this.paginator;
        this.isLoading.set(false);
      },
      error: (error) => {
        this.isLoading.set(false);
        this.showError(error, 'No fue posible cargar los proyectos');
      }
    });
  }

  goToProjectDetail(projectId: number): void {
    this.router.navigate(['/page/projects', projectId]);
  }

  openModalCreateProject(): void {
    const dialogRef = this.dialogModel.open(ModalCreateProjectComponent, {
      minWidth: '300px',
      maxWidth: '1000px',
      width: '840px',
      disableClose: true,
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.getProjects();
      }
    });
  }

  // El mismo modal sirve para editar: se le envía el proyecto seleccionado.
  openModalUpdateProject(projectInformation: any): void {
    const dialogRef = this.dialogModel.open(ModalCreateProjectComponent, {
      minWidth: '300px',
      maxWidth: '1000px',
      width: '840px',
      disableClose: true,
      data: { project: projectInformation }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.getProjects();
      }
    });
  }

  deleteProject(project: any): void {
    Swal.fire({
      title: '¿Eliminar proyecto?',
      text: `Se eliminará "${project.nombre}" y se retirarán todos sus usuarios asignados.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#d33',
    }).then((result) => {
      if (!result.isConfirmed) {
        return;
      }

      this._projectsService.deleteProject(project.id).subscribe({
        next: (response) => {
          this._alertService.showNotification('snackbar-success', response.message);
          this.getProjects();
        },
        error: (error) => {
          this.showError(error, 'Error al eliminar el proyecto');
        }
      });
    });
  }

  private showError(error: any, defaultMessage: string): void {
    const errorMessage = error.error?.message || defaultMessage;
    this._alertService.showNotification('snackbar-danger', errorMessage);
  }

}
