import { Component, Inject, OnInit, signal } from '@angular/core';
import { FormGroup, FormBuilder, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogActions, MatDialogClose, MatDialogContent, MatDialogModule, MatDialogRef, MatDialogTitle } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import Swal from 'sweetalert2';
import { ProjectsService } from 'app/services/projects/projects.service';
import { UsersService } from 'app/services/users/users.service';
import { AlertService } from 'app/services/alert/alert.service';

// Un solo modal para crear y editar proyectos:
// - Sin data.project  -> modo creación.
// - Con data.project  -> modo edición (el formulario llega precargado).
@Component({
  selector: 'app-modal-create-project',
  imports: [FormsModule, MatDialogModule, MatButtonModule, MatSelectModule, MatFormFieldModule, MatInputModule, MatDialogActions, MatDialogClose, MatDialogTitle, MatDialogContent, ReactiveFormsModule],
  templateUrl: './modal-create-project.component.html',
  styleUrl: './modal-create-project.component.scss'
})
export class ModalCreateProjectComponent implements OnInit {

  formProject!: FormGroup;
  // signals: la vista se actualiza sola cuando cambian (Angular 22 es "zoneless")
  administratorsValues = signal<any[]>([]);
  isSaving = signal(false);
  isEditMode = false;

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: any,
    private readonly _formBuilder: FormBuilder,
    private readonly _projectsService: ProjectsService,
    private readonly _userService: UsersService,
    private readonly _alertService: AlertService,
    private readonly dialogRef: MatDialogRef<ModalCreateProjectComponent>,
  ) {
    this.isEditMode = !!this.data?.project;
    this.createFormProject();
  }

  ngOnInit(): void {
    if (this.isEditMode) {
      this.getAllAdministrator();
      this.loadProjectData(this.data.project);
    }
  }

  createFormProject() {
    this.formProject = this._formBuilder.group({
      nombre: ['', [Validators.required, Validators.maxLength(100)]],
      descripcion: ['', Validators.maxLength(500)],
      // Solo se usa al editar: permite cambiar el administrador responsable del proyecto.
      administrador_id: [null]
    });
  }

  loadProjectData(project: any) {
    this.formProject.patchValue({
      nombre: project.nombre,
      descripcion: project.descripcion,
      administrador_id: project.administrador_id
    });
  }

  getAllAdministrator() {
    this._userService.getAllAdministrator().subscribe({
      next: (res) => {
        this.administratorsValues.set(res.users);
      },
      error: (err) => {
        console.error(err);
      }
    });
  }

  onSubmit() {
    if (this.formProject.invalid) {
      Swal.fire('Error', 'Por favor completa los campos obligatorios', 'error');
      return;
    }

    const projectDataInformation: any = {
      nombre: this.formProject.get('nombre')?.value.trim(),
      descripcion: this.formProject.get('descripcion')?.value?.trim() || null,
    };

    if (this.isEditMode) {
      projectDataInformation.administrador_id = this.formProject.get('administrador_id')?.value;
      this.updateProject(projectDataInformation);
    } else {
      this.createProject(projectDataInformation);
    }
  }

  private createProject(projectData: any) {
    this.isSaving.set(true);
    this._projectsService.createProject(projectData).subscribe({
      next: () => {
        this._alertService.showNotification('snackbar-success', 'Proyecto creado correctamente');
        this.formProject.reset();
        this.dialogRef.close(true);
      },
      error: (error) => {
        this.isSaving.set(false);
        this.showError(error);
      }
    });
  }

  private updateProject(projectData: any) {
    const projectId = this.data.project.id;
    const changedAdministrator = Number(projectData.administrador_id) !== Number(this.data.project.administrador_id);

    this.isSaving.set(true);
    this._projectsService.updateProject(projectId, projectData).subscribe({
      next: () => {
        const message = changedAdministrator
          ? 'Proyecto actualizado. Ahora lo administra otro administrador.'
          : 'Proyecto actualizado correctamente';
        this._alertService.showNotification('snackbar-success', message);
        this.dialogRef.close(true);
      },
      error: (error) => {
        this.isSaving.set(false);
        this.showError(error);
      }
    });
  }

  private showError(error: any) {
    const errorMessage = error.error?.message || 'Ocurrió un error inesperado. Por favor, intenta nuevamente.';
    this._alertService.showNotification('snackbar-danger', errorMessage);
  }
}
