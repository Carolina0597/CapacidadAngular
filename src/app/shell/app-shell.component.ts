import { Component, HostListener, OnInit, computed, signal } from '@angular/core'
import { CommonModule } from '@angular/common'
import { Router, RouterOutlet, RouterLink, NavigationEnd } from '@angular/router'
import { filter } from 'rxjs/operators'
import { IconComponent } from '../ui/icon.component'
import { ModalComponent } from '../ui/ui'
import { NotifDrawerComponent } from './notif-drawer.component'
import { PERIODOS, Role, ROLE_LABEL, USERS, type Role as RoleType } from '../core/domain'
import { GcoStore, sel } from '../core/store'
import { canCreateEvent, CREATE_EVENT, navForRole, REAL_SCREENS, routeByHref } from '../core/routes'

const BOOT_FIELDS = ['Nombre', 'Cédula', 'Correo', 'Cargo', 'Área', 'Vicepresidencia', 'Líder directo', 'Roles', 'Permisos', 'Estado activo']

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, IconComponent, ModalComponent, NotifDrawerComponent],
  template: `
    <!-- Boot / validación -->
    <div *ngIf="!mounted() || !booted(); else app" class="gco min-h-screen flex items-center justify-center p-4">
      <div class="w-full max-w-sm text-center fade">
        <div class="inline-flex items-center justify-center rounded-[18px] mb-4" style="width:58px;height:58px;background:var(--gco-navy)"><app-icon name="building-2" [size]="26" style="color:#fff"></app-icon></div>
        <div class="font-extrabold" style="font-size:20px"><span style="color:var(--gco-navy)">siste</span><span style="color:var(--gco-green)">crédito</span></div>
        <div class="font-extrabold mt-1" style="color:var(--gco-green)">For+</div>
        <p class="text-sm mt-2 mb-4" style="color:var(--gco-text-2)">Estamos validando tu información y permisos</p>
        <div class="p-4 rounded-[16px] text-left" style="background:var(--gco-surface);border:1px solid var(--gco-border);box-shadow:var(--gco-sh-1)">
          <div class="grid grid-cols-2 gap-2">
            <div *ngFor="let f of bootFields; let i = index" class="flex items-center gap-2 text-xs" [style.color]="i < bootDone() ? 'var(--gco-text)' : 'var(--gco-text-3)'">
              <span class="inline-flex items-center justify-center rounded-full" style="width:18px;height:18px" [style.background]="i < bootDone() ? 'var(--gco-green-soft)' : 'var(--gco-surface-2)'" [style.border]="i < bootDone() ? 'none' : '1px solid var(--gco-border)'">
                <app-icon *ngIf="i < bootDone()" name="check" [size]="11" style="color:var(--gco-green-dark)"></app-icon>
                <app-icon *ngIf="i >= bootDone()" name="loader-2" [size]="10" class="spin" style="color:var(--gco-text-3)"></app-icon>
              </span>{{ f }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <ng-template #app>
      <div class="gco min-h-screen flex">
        <!-- Sidebar desktop -->
        <aside class="hidden lg:block shrink-0" style="width:232px">
          <div class="fixed top-0 left-0 h-screen" style="width:232px">
            <ng-container *ngTemplateOutlet="sidebar"></ng-container>
          </div>
        </aside>
        <!-- Sidebar móvil -->
        <div *ngIf="mobileNav()" class="lg:hidden fixed inset-0 flex" style="z-index:50">
          <div class="absolute inset-0" style="background:rgba(9,20,40,.5)" (click)="mobileNav.set(false)"></div>
          <div class="relative w-64 h-full fade"><ng-container *ngTemplateOutlet="sidebar"></ng-container></div>
        </div>

        <div class="flex-1 min-w-0 flex flex-col">
          <header class="sticky top-0 flex items-center gap-2 px-4 md:px-8" style="height:64px;background:var(--gco-surface);border-bottom:1px solid var(--gco-border);z-index:30">
            <button type="button" (click)="mobileNav.set(true)" class="fx lg:hidden p-1.5 rounded-lg" style="color:var(--gco-text)"><app-icon name="menu" [size]="22"></app-icon></button>
            <span class="lg:hidden font-extrabold" style="font-size:15px"><span style="color:var(--gco-navy)">siste</span><span style="color:var(--gco-green)">crédito</span></span>
            <div class="flex-1"></div>

            <!-- Periodo -->
            <div class="relative" data-menu>
              <button type="button" (click)="perOpen.set(!perOpen())" class="fx hidden sm:inline-flex items-center gap-2 rounded-[10px] px-3 py-2 text-[13px] font-semibold" style="background:var(--gco-surface-2);border:1px solid var(--gco-border);color:var(--gco-text)">
                <app-icon name="calendar-days" [size]="15" style="color:var(--gco-green-dark)"></app-icon>{{ periodo() }}<app-icon name="chevron-down" [size]="14" style="color:var(--gco-text-3)"></app-icon>
              </button>
              <div *ngIf="perOpen()" class="absolute right-0 mt-1.5 w-44 py-1.5 pop" style="background:var(--gco-surface);border:1px solid var(--gco-border);border-radius:var(--gco-r-lg);box-shadow:var(--gco-sh-pop);z-index:40">
                <button *ngFor="let p of periodos" type="button" (click)="setPeriodo(p)" class="fx w-full flex items-center justify-between px-3 py-2 text-sm hover:bg-[color:var(--gco-surface-2)]" style="color:var(--gco-text)">{{ p }}<app-icon *ngIf="p === periodo()" name="check" [size]="14" style="color:var(--gco-green-dark)"></app-icon></button>
              </div>
            </div>

            <!-- Rol -->
            <div class="relative" data-menu>
              <button type="button" (click)="roleOpen.set(!roleOpen())" class="fx inline-flex items-center gap-2 rounded-[10px] px-3 py-2 text-[13px] font-semibold" style="background:var(--gco-surface-2);border:1px solid var(--gco-border);color:var(--gco-text)">
                <app-icon name="user-cog" [size]="15" style="color:var(--gco-navy)"></app-icon><span class="hidden sm:inline">{{ roleLabel[role()] }}</span><app-icon name="chevron-down" [size]="14" style="color:var(--gco-text-3)"></app-icon>
              </button>
              <div *ngIf="roleOpen()" class="absolute right-0 mt-1.5 w-56 py-1.5 pop" style="background:var(--gco-surface);border:1px solid var(--gco-border);border-radius:var(--gco-r-lg);box-shadow:var(--gco-sh-pop);z-index:40">
                <div class="px-3 py-1 text-[11px] font-semibold uppercase" style="color:var(--gco-text-3)">Elige cómo quieres entrar</div>
                <div class="px-3 pb-1 text-[10px]" style="color:var(--gco-text-3)">Tu vista personal de colaborador y los roles adicionales asignados.</div>
                <button *ngFor="let r of user().roles" type="button" (click)="changeRole(r)" class="fx w-full flex items-center justify-between px-3 py-2 text-sm hover:bg-[color:var(--gco-surface-2)]" style="color:var(--gco-text)">
                  <span><span class="block">{{ roleLabel[r] }}</span><span class="block text-[10px]" style="color:var(--gco-text-3)">{{ r === RoleEnum.Colaborador ? 'Mi experiencia personal' : 'Rol adicional · ' + user().area }}</span></span>
                  <app-icon *ngIf="r === role()" name="check" [size]="14" style="color:var(--gco-green-dark)"></app-icon>
                </button>
              </div>
            </div>

            <span class="hidden md:inline-block w-px h-6 mx-1" style="background:var(--gco-border)"></span>
            <button type="button" (click)="notifOpen.set(true)" class="fx relative p-2 rounded-lg" style="color:var(--gco-text-2)">
              <app-icon name="mail" [size]="19" [strokeWidth]="1.9"></app-icon>
              <span *ngIf="unread() > 0" class="absolute top-0.5 right-0.5 min-w-4 h-4 px-1 rounded-full text-[10px] font-bold inline-flex items-center justify-center text-white" style="background:var(--gco-red)">{{ unread() }}</span>
            </button>
            <button type="button" class="fx p-2 rounded-lg" style="color:var(--gco-text-2)"><app-icon name="help-circle" [size]="19" [strokeWidth]="1.9"></app-icon></button>
            <button type="button" (click)="loginOpen.set(true)" class="fx flex items-center gap-2.5 pl-1.5 pr-2.5 py-1 rounded-full" style="background:var(--gco-surface-2);border:1px solid var(--gco-border)">
              <span class="inline-flex items-center justify-center rounded-full text-[11px] font-bold text-white" style="width:30px;height:30px;background:var(--gco-navy)">{{ user().ini }}</span>
              <span class="hidden md:flex flex-col items-start leading-tight">
                <span class="text-[13px] font-semibold" style="color:var(--gco-text)">{{ user().corto }}</span>
                <span class="text-[11px]" style="color:var(--gco-text-3)">{{ roleLabel[role()] }}</span>
              </span>
              <app-icon name="chevron-down" [size]="13" class="hidden md:inline" style="color:var(--gco-text-3)"></app-icon>
            </button>
          </header>

          <main class="flex-1 overflow-y-auto sc">
            <div class="max-w-[1440px] mx-auto px-4 md:px-8 py-7 pb-16"><router-outlet></router-outlet></div>
          </main>
        </div>

        <app-notif-drawer [open]="notifOpen()" [role]="role()" (closed)="notifOpen.set(false)"></app-notif-drawer>

        <app-modal [open]="loginOpen()" (closed)="loginOpen.set(false)" title="Cambiar usuario de demostración" [w]="420" [hasFooter]="false">
          <p class="text-sm mb-3" style="color:var(--gco-text-2)">El usuario activo y su rol se guardan y sobreviven a la recarga.</p>
          <button *ngFor="let x of demoUsers" type="button" (click)="switchUser(x.id)" class="fx w-full flex items-center gap-3 p-3 rounded-[12px] mb-2 text-left"
            [style.border]="'1.5px solid ' + (user().id === x.id ? 'var(--gco-green)' : 'var(--gco-border)')" [style.background]="user().id === x.id ? 'var(--gco-green-soft)' : 'var(--gco-surface)'">
            <span class="inline-flex items-center justify-center rounded-full text-xs font-bold text-white" style="width:36px;height:36px;background:var(--gco-navy)">{{ x.ini }}</span>
            <span class="flex-1"><span class="block text-sm font-bold">{{ x.nombre }}</span><span class="block text-xs" style="color:var(--gco-text-3)">{{ x.cargo }} · {{ rolesLabel(x) }}</span></span>
            <app-icon *ngIf="user().id === x.id" name="check" [size]="16" style="color:var(--gco-green-dark)"></app-icon>
          </button>
          <button type="button" (click)="resetDemo()" class="fx text-xs mt-1" style="color:var(--gco-red)"><app-icon name="rotate-ccw" [size]="12" class="inline"></app-icon> Reiniciar datos de demostración</button>
        </app-modal>
      </div>
    </ng-template>

    <!-- Sidebar template -->
    <ng-template #sidebar>
      <div class="flex flex-col h-full" style="background:var(--gco-navy)">
        <div class="px-5 pt-6 pb-5">
          <div class="font-extrabold leading-none" style="font-size:21px;letter-spacing:-0.01em"><span class="text-white">siste</span><span style="color:var(--gco-green)">crédito</span></div>
          <div class="mt-3 flex items-baseline gap-2"><span class="font-extrabold leading-none" style="color:var(--gco-green);font-size:17px">For+</span><span class="text-[11px] leading-tight" style="color:var(--gco-navy-muted)">Formación<br />que transforma</span></div>
        </div>
        <div *ngIf="canCreate()" class="px-3 pb-3">
          <a [routerLink]="createEvent.href" class="fx w-full flex items-center justify-center gap-2 rounded-[10px] px-3 py-2.5 text-[13.5px] font-bold text-white" style="background:var(--gco-green)">
            <app-icon name="calendar-plus" [size]="17" [strokeWidth]="2.2"></app-icon>{{ createEvent.label }}
          </a>
        </div>
        <nav class="flex-1 overflow-y-auto nsc px-3 pb-4 space-y-4">
          <div *ngFor="let g of groups()">
            <div class="px-3 mb-1.5 text-[10px] font-bold uppercase" style="color:var(--gco-navy-muted);letter-spacing:0.08em">{{ g.group }}</div>
            <div class="space-y-1">
              <a *ngFor="let item of g.items" [routerLink]="item.href"
                class="fx group w-full flex items-center gap-3 rounded-[10px] pl-3 pr-2.5 py-2.5 text-[13.5px] font-medium transition-colors"
                [ngStyle]="item.key === activeKey() ? { background: 'var(--gco-green)', color: '#fff', fontWeight: 600 } : { color: 'var(--gco-navy-text)' }"
                [class.hover:bg-white]="item.key !== activeKey()">
                <app-icon [name]="item.icon" [size]="17" [strokeWidth]="item.key === activeKey() ? 2.4 : 1.9" [style.color]="item.key === activeKey() ? '#fff' : 'var(--gco-navy-muted)'"></app-icon>
                <span class="truncate">{{ item.label }}</span>
                <span *ngIf="!realScreens.includes(item.key)" class="ml-auto text-[8.5px] font-bold px-1.5 py-0.5 rounded-full tracking-wide" [style.background]="item.key === activeKey() ? 'rgba(255,255,255,.22)' : 'rgba(255,255,255,.07)'" [style.color]="item.key === activeKey() ? '#fff' : 'var(--gco-navy-muted)'">PRONTO</span>
              </a>
            </div>
          </div>
        </nav>
        <div class="mt-auto px-4 pb-5 pt-2">
          <div class="w-full overflow-hidden rounded-[14px] mb-3" style="border:1px solid var(--gco-navy-line)">
            <img src="/gco/rocket.png" alt="" aria-hidden="true" class="block w-full select-none pointer-events-none" />
          </div>
          <p class="text-[12px] leading-snug font-medium px-1" style="color:var(--gco-navy-text)">Impulsamos el desarrollo que mueve a <span class="font-bold text-white">Siste<span style="color:var(--gco-green)">crédito</span></span></p>
        </div>
      </div>
    </ng-template>`,
})
export class AppShellComponent implements OnInit {
  RoleEnum = Role
  roleLabel = ROLE_LABEL
  periodos = PERIODOS
  createEvent = CREATE_EVENT
  realScreens = REAL_SCREENS
  bootFields = BOOT_FIELDS
  demoUsers = ['daniel', 'alejandro', 'carolina', 'valeria'].map((id) => USERS[id]).filter(Boolean)

  mounted = signal(false)
  bootDone = signal(0)
  mobileNav = signal(false)
  notifOpen = signal(false)
  roleOpen = signal(false)
  perOpen = signal(false)
  loginOpen = signal(false)
  private currentUrl = signal('/')

  constructor(private store: GcoStore, private router: Router) {}

  role = computed(() => sel.role(this.store.state()))
  periodo = computed(() => this.store.state().session.periodo)
  user = computed(() => sel.user(this.store.state()))
  unread = computed(() => sel.unreadFor(this.role(), this.user()?.correo || '')(this.store.state()))
  booted = computed(() => this.store.state().session.booted)
  groups = computed(() => navForRole(this.role()))
  canCreate = computed(() => canCreateEvent(this.role()))
  activeKey = computed(() => {
    const r = this.role()
    return routeByHref(this.currentUrl().split('?')[0])?.key ?? (r === Role.Colaborador || r === Role.Lider ? 'miCapacidad' : r === Role.AreaPromotora ? 'calendario' : 'gestion')
  })

  ngOnInit() {
    this.store.hydrateFromStorage()
    this.currentUrl.set(this.router.url)
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe((e) => {
      this.currentUrl.set((e as NavigationEnd).urlAfterRedirects)
      this.mobileNav.set(false)
    })
    // Animación de arranque
    let i = 0
    const timer = setInterval(() => {
      i += 1
      this.bootDone.set(i)
      if (i >= BOOT_FIELDS.length) {
        clearInterval(timer)
        setTimeout(() => { this.store.boot(); this.mounted.set(true) }, 300)
      }
    }, 110)
  }

  @HostListener('document:mousedown', ['$event'])
  onDocClick(e: MouseEvent) {
    const el = e.target as HTMLElement
    if (!el.closest('[data-menu]')) { this.roleOpen.set(false); this.perOpen.set(false) }
  }

  setPeriodo(p: any) { this.store.setPeriodo(p); this.perOpen.set(false) }
  rolesLabel(x: any) { return x.roles.map((r: RoleType) => ROLE_LABEL[r]).join(', ') }

  changeRole(r: RoleType) {
    const demoByRole: Record<RoleType, string> = { [Role.Colaborador]: 'daniel', [Role.Lider]: 'alejandro', [Role.AreaPromotora]: 'carolina', [Role.ForPlus]: 'valeria' }
    if (!this.user().roles.includes(r)) this.store.login(demoByRole[r])
    this.store.setRole(r)
    this.roleOpen.set(false)
    const target = r === Role.Colaborador || r === Role.Lider ? '/capacidad' : r === Role.AreaPromotora ? '/calendario' : '/gestion-de-eventos'
    this.router.navigateByUrl(target)
  }
  switchUser(id: string) {
    this.store.login(id)
    this.loginOpen.set(false)
    const preferred: Record<string, RoleType> = { daniel: Role.Colaborador, alejandro: Role.Lider, carolina: Role.AreaPromotora, valeria: Role.ForPlus }
    const rr = preferred[id] ?? USERS[id]?.roles[0] ?? Role.Colaborador
    this.store.setRole(rr)
    this.router.navigateByUrl(rr === Role.Colaborador || rr === Role.Lider ? '/capacidad' : rr === Role.AreaPromotora ? '/calendario' : '/gestion-de-eventos')
  }
  resetDemo() { this.store.reset(); this.loginOpen.set(false); this.router.navigateByUrl('/') }
}
