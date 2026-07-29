import { Component, OnInit, computed } from '@angular/core'
import { CommonModule } from '@angular/common'
import { ActivatedRoute, Router } from '@angular/router'
import { IconComponent } from '../ui/icon.component'
import { GcoStore, sel } from '../core/store'
import { redirectFor } from '../core/routes'

@Component({
  selector: 'app-redirect',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `<div class="flex items-center justify-center py-24" style="color:var(--gco-text-3)"><app-icon name="loader-2" [size]="18" class="animate-spin"></app-icon><span class="ml-2 text-sm">Redirigiendo…</span></div>`,
})
export class RedirectComponent implements OnInit {
  constructor(private store: GcoStore, private router: Router, private route: ActivatedRoute) {}
  role = computed(() => sel.role(this.store.state()))
  ngOnInit() {
    const from = this.route.snapshot.data['from'] as string
    const target = redirectFor(from, this.role()) ?? '/'
    this.router.navigateByUrl(target, { replaceUrl: true })
  }
}
