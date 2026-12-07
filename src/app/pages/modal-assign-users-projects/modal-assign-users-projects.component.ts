import { Component, Inject, OnInit, signal } from '@angular/core';
import { FormGroup, FormBuilder, Validators, ReactiveFormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogActions, MatDialogClose, MatDialogContent, MatDialogModule, MatDialogRef, MatDialogTitle } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ProjectsService } from 'app/services/projects/projects.service';
import { UsersService } from 'app/services/users/users.service';
import { AlertService } from 'app/services/alert/alert.service';

// Recibe en data: { projectId, projectName, assignedUserIds }
@Component({
  selector: 'app-modal-assign-users-projects',
  imports: [MatDialogModule, MatButtonModule, MatSelectModule, MatFormFieldModule, MatProgressSpinnerModule, MatDialogActions, MatDialogClose, MatDialogTitle, MatDialogContent, ReactiveFormsModule],
  templateUrl: './modal-assign-users-projects.component.html',
  styleUrl: './modal-assign-users-projects.component.scss'
})
export class ModalAssignUsersProjectsComponent implements OnInit {

  formAssignUsers!: FormGroup;
  // signals: la vista se actualiza sola cuando cambian (Angular 22 es "zoneless")
  availableUsers = signal<any[]>([]);
  isLoading = signal(false);
  isSaving = signal(false);

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: any,
    private readonly _formBuilder: FormBuilder,
    private readonly _projectsService: ProjectsService,
    private readonly _userService: UsersService,
    private readonly _alertService: AlertService,
    private readonly dialogRef: MatDialogRef<ModalAssignUsersProjectsComponent>,
  ) {
    this.formAssignUsers = this._formBuilder.group({
      usuario_ids: [[], Validators.required]
    });
  }

  ngOnInit(): void {
    this.getAvailableUsers();
  }

  // Usuarios (rol Usuario) a cargo del administrador, sin los que ya están en el proyecto.
  getAvailableUsers() {
    this.isLoading.set(true);
    const assignedUserIds: number[] = this.data?.assignedUserIds || [];

    this._userService.getAllUsers().subscribe({
      next: (res) => {
        this.availableUsers.set((res.users || []).filter((user: any) => !assignedUserIds.includes(user.id)));
        this.isLoading.set(false);
      },
      error: (error) => {
        this.isLoading.set(false);
        this.showError(error, 'No fue posible cargar los usuarios');
      }
    });
  }

  onSubmit() {
    const usuarioIds: number[] = this.formAssignUsers.get('usuario_ids')?.value || [];

    if (usuarioIds.length === 0) {
      this._alertService.showNotification('snackbar-warning', 'Selecciona al menos un usuario');
      return;
    }

    this.isSaving.set(true);
    this._projectsService.assignUsersToProject(this.data.projectId, usuarioIds).subscribe({
      next: (response) => {
        this._alertService.showNotification('snackbar-success', response.message);
        this.dialogRef.close(true);
      },
      error: (error) => {
        this.isSaving.set(false);
        this.showError(error, 'Ocurrió un error al asignar los usuarios');
      }
    });
  }

  private showError(error: any, defaultMessage: string) {
    const errorMessage = error.error?.message || defaultMessage;
    this._alertService.showNotification('snackbar-danger', errorMessage);
  }
}
