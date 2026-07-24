// Director-panel chrome: the record/fullscreen/gear control cluster, the
// clean-capture reopen dot, the slide-up panel shell with language tabs,
// quick start, section tabs and the clean-mode button. Section bodies live
// in their own files.
//
// #directorPanel is toggled via the `open` class only (never `hidden`) —
// the CSS slide transition depends on the class.
import { useApp } from '../AppContext';
import { ProfileSection } from './ProfileSection';
import { AudienceSection } from './AudienceSection';
import { MoneySection } from './MoneySection';
import { BattleSection } from './BattleSection';
import { MoreSection } from './MoreSection';

function Controls(): JSX.Element {
  const { live, actions } = useApp();
  return (
    <div id="controls" hidden={live.cleanCaptureMode}>
      <button
        id="recordBtn"
        className={'ctrlBtn' + (live.isRecording ? ' recording' : '')}
        aria-label={live.isRecording ? 'Stop recording' : 'Record clip'}
        onClick={() => (live.isRecording ? actions.stopRecording() : actions.startRecording())}
      >
        {live.isRecording ? '⏹' : '⏺'}
      </button>
      <button id="fullscreenBtn" className="ctrlBtn" onClick={() => actions.toggleFullscreen()}>⛶</button>
      <button id="gearBtn" className="ctrlBtn" onClick={() => actions.setPanelOpen(!live.panelOpen)}>⚙️</button>
    </div>
  );
}

// Visually a tiny dim dot (unobtrusive while recording), but with a full
// tap-sized hit area from CSS — the only way back out of clean capture mode.
function ReopenDot(): JSX.Element {
  const { live, actions } = useApp();
  return (
    <div id="reopenDot" hidden={!live.cleanCaptureMode} onClick={() => actions.exitCleanCaptureMode()}></div>
  );
}

function PanelTop(): JSX.Element {
  const { config, t, actions } = useApp();
  return (
    <div id="panelTop">
      <div className="row tabs" id="langTabs">
        {(['en', 'ru'] as Language[]).map((lang) => (
          <button
            key={lang}
            data-l={lang}
            className={'tab' + (config.language === lang ? ' active' : '')}
            onClick={() => actions.setLanguage(lang)}
          >
            {lang.toUpperCase()}
          </button>
        ))}
      </div>
      <button id="quickStartBtn" className="fullBtn quickStart" onClick={() => actions.quickStart()}>
        {t.quickStart}
      </button>
    </div>
  );
}

const SECTIONS: Array<{ name: SectionName; labelKey: 'secProfile' | 'secAudience' | 'secMoney' | 'secBattle' | 'secMore' }> = [
  { name: 'profile', labelKey: 'secProfile' },
  { name: 'audience', labelKey: 'secAudience' },
  { name: 'money', labelKey: 'secMoney' },
  { name: 'battle', labelKey: 'secBattle' },
  { name: 'more', labelKey: 'secMore' },
];

function SectionTabs(): JSX.Element {
  const { live, t, actions } = useApp();
  return (
    <div className="row tabs" id="sectionTabs">
      {SECTIONS.map((section) => (
        <button
          key={section.name}
          data-s={section.name}
          className={'tab' + (live.activeSection === section.name ? ' active' : '')}
          onClick={() => actions.setActiveSection(section.name)}
        >
          {t[section.labelKey]}
        </button>
      ))}
    </div>
  );
}

function CleanModeRow(): JSX.Element {
  const { t, actions } = useApp();
  return (
    <div className="row" id="cleanModeRow">
      <button id="cleanModeBtn" className="fullBtn primary" onClick={() => actions.enterCleanCaptureMode()}>
        {t.cleanMode}
      </button>
    </div>
  );
}

function DirectorPanel(): JSX.Element {
  const { live } = useApp();
  return (
    <div id="directorPanel" className={live.panelOpen ? 'open' : ''}>
      <div id="panelHandle"></div>
      <PanelTop />
      <SectionTabs />
      <div id="panelScroll">
        <ProfileSection />
        <AudienceSection />
        <MoneySection />
        <BattleSection />
        <MoreSection />
      </div>
      <CleanModeRow />
    </div>
  );
}

export function DirectorPanelRoot(): JSX.Element {
  return (
    <React.Fragment>
      <Controls />
      <ReopenDot />
      <DirectorPanel />
    </React.Fragment>
  );
}

