import { QUALITY_PRESETS } from '../core/Quality';
import type { FrameStats } from '../core/Stats';
import type { QualityTier } from '../vite-env';

export interface HUDCallbacks {
  onSelectQuality: (tier: QualityTier) => void;
  onImportModel: (file: File) => Promise<void>;
  onToggleTouchControls: (visible: boolean) => void;
}

export class GameHUD {
  readonly root: HTMLDivElement;
  private readonly topRight: HTMLDivElement;
  private readonly fpsLabel: HTMLSpanElement;
  private readonly tierTag: HTMLSpanElement;
  private readonly callsValue: HTMLElement;
  private readonly trisValue: HTMLElement;
  private readonly statusToast: HTMLDivElement;
  private readonly qualityButtons = new Map<QualityTier, HTMLButtonElement>();
  private readonly touchCheckbox: HTMLInputElement;
  private readonly fileInput: HTMLInputElement;

  constructor(
    container: HTMLElement,
    initialQuality: QualityTier,
    initialTouchVisible: boolean,
    callbacks: HUDCallbacks,
  ) {
    this.root = document.createElement('div');
    this.root.className = 'hud-root';

    // Top-left title badge
    const badge = document.createElement('div');
    badge.className = 'hud-title-badge';
    badge.innerHTML =
      '<span class="hud-title-dot"></span><span>夕凪海滨<span class="hud-title-sub"> · Sunset Promenade</span></span>';

    // Top-right collapsible quality & FPS capsule
    this.topRight = document.createElement('div');
    this.topRight.className = 'hud-top-right';

    const pill = document.createElement('button');
    pill.type = 'button';
    pill.className = 'hud-pill';
    pill.setAttribute('aria-label', '展开画质与性能设置');

    this.fpsLabel = document.createElement('span');
    this.fpsLabel.className = 'hud-fps';
    this.fpsLabel.textContent = '60 FPS';

    this.tierTag = document.createElement('span');
    this.tierTag.className = 'hud-tier-tag';
    this.tierTag.textContent = QUALITY_PRESETS[initialQuality].label;

    const chevron = document.createElement('span');
    chevron.className = 'hud-chevron';
    chevron.textContent = '▼';

    pill.append(this.fpsLabel, this.tierTag, chevron);
    pill.addEventListener('click', () => {
      this.topRight.classList.toggle('expanded');
    });

    const panel = document.createElement('div');
    panel.className = 'hud-panel';

    // Quality switcher
    const qSection = document.createElement('div');
    const qLabel = document.createElement('div');
    qLabel.className = 'hud-section-label';
    qLabel.textContent = '画质档位';

    const qRow = document.createElement('div');
    qRow.className = 'hud-quality-row';

    (['high', 'medium', 'low'] as const).forEach((tier) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hud-q-btn';
      btn.textContent = tier === 'high' ? '高' : tier === 'medium' ? '中' : '低';
      btn.addEventListener('click', () => {
        callbacks.onSelectQuality(tier);
      });
      this.qualityButtons.set(tier, btn);
      qRow.appendChild(btn);
    });
    qSection.append(qLabel, qRow);

    // Performance stats
    const metrics = document.createElement('div');
    metrics.className = 'hud-metrics';
    metrics.innerHTML =
      '<div>DrawCalls: <strong id="hud-dc">0</strong></div><div>Tris: <strong id="hud-tri">0k</strong></div>';
    this.callsValue = metrics.querySelector('#hud-dc') as HTMLElement;
    this.trisValue = metrics.querySelector('#hud-tri') as HTMLElement;

    // Local VRM / GLB loader
    this.fileInput = document.createElement('input');
    this.fileInput.type = 'file';
    this.fileInput.accept = '.vrm,.glb';
    this.fileInput.style.display = 'none';
    this.fileInput.addEventListener('change', async () => {
      const file = this.fileInput.files?.[0];
      if (!file) return;
      this.setStatus(`正在加载 ${file.name}...`);
      try {
        await callbacks.onImportModel(file);
        this.setStatus(`已切换角色：${file.name}`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : '模型加载失败';
        this.setStatus(`回退占位主角：${msg}`);
      } finally {
        this.fileInput.value = '';
      }
    });

    const importBtn = document.createElement('button');
    importBtn.type = 'button';
    importBtn.className = 'hud-action-btn';
    importBtn.textContent = '导入外部 .vrm / .glb 角色';
    importBtn.addEventListener('click', () => this.fileInput.click());

    // Mobile control toggle
    const touchRow = document.createElement('label');
    touchRow.className = 'hud-toggle-row';
    const touchText = document.createElement('span');
    touchText.textContent = '显示虚拟摇杆 / 触控键';
    this.touchCheckbox = document.createElement('input');
    this.touchCheckbox.type = 'checkbox';
    this.touchCheckbox.checked = initialTouchVisible;
    this.touchCheckbox.addEventListener('change', () => {
      callbacks.onToggleTouchControls(this.touchCheckbox.checked);
    });
    touchRow.append(touchText, this.touchCheckbox);

    this.statusToast = document.createElement('div');
    this.statusToast.className = 'hud-status-toast';
    this.statusToast.textContent = '当前：二次元占位主角（支持热载 VRM）';

    panel.append(qSection, metrics, importBtn, touchRow, this.statusToast, this.fileInput);
    this.topRight.append(pill, panel);

    // Desktop controls hint
    const hint = document.createElement('div');
    hint.className = 'hud-desktop-hint';
    hint.textContent = 'WASD 移动 · Shift 冲刺 · Space 跳跃 / 长按喷气飞行 · 鼠标拖拽转视角';

    this.root.append(badge, this.topRight, hint);
    container.appendChild(this.root);

    this.setQuality(initialQuality);
  }

  setQuality(tier: QualityTier): void {
    this.tierTag.textContent = QUALITY_PRESETS[tier].label;
    for (const [k, btn] of this.qualityButtons.entries()) {
      btn.classList.toggle('active', k === tier);
    }
  }

  setVisible(visible: boolean): void {
    this.root.classList.toggle('hud-hidden', !visible);
  }

  setExpanded(expanded: boolean): void {
    this.topRight.classList.toggle('expanded', expanded);
  }

  setTouchToggleState(checked: boolean): void {
    this.touchCheckbox.checked = checked;
  }

  setStatus(message: string): void {
    this.statusToast.textContent = message;
  }

  updateStats(stats: FrameStats): void {
    this.fpsLabel.textContent = `${stats.fps} FPS`;
    this.callsValue.textContent = String(stats.calls);
    this.trisValue.textContent = `${(stats.triangles / 1000).toFixed(1)}k`;
  }

  dispose(): void {
    this.root.remove();
  }
}
