import { Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '@core';
import { ROLES } from 'app/shared/models/enums';
import { BreadcrumbComponent } from '@shared/components/breadcrumb/breadcrumb.component';


@Component({
  selector: 'app-main',
  templateUrl: './main.component.html',
  styleUrls: ['./main.component.scss'],
  standalone: true,
  imports: [
    BreadcrumbComponent,
    RouterLink,
    MatButtonModule,
    MatIconModule
  ],
})
export class MainComponent implements OnInit {

  breadscrums = [
    {
      title: 'Inicio',
      items: [],
      active: 'Dashboard',
    },
  ];

  userName = '';
  userEmail = '';
  roleName = '';
  permissions: string[] = [];
  isAdmin = false;

  constructor(private readonly _authService: AuthService) { }

  // La información sale del token JWT guardado al iniciar sesión (id, nombre, email, rol_id y permisos).
  ngOnInit(): void {
    const userInfo = this._authService.getAuthFromSessionStorage();
    const roleInfo = this._authService.getRoleInfoByToken();

    this.userName = userInfo?.nombre || '';
    this.userEmail = userInfo?.email || '';
    this.roleName = roleInfo?.roleName || 'Sin rol';
    this.permissions = userInfo?.permisos || [];
    this.isAdmin = roleInfo?.roleId === ROLES.ADMIN;
  }

}
