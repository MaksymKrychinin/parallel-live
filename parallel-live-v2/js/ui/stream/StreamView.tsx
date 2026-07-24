// Composes the on-stream visual layer. #topChrome groups the top HUD into
// one real flex column so elements stack in normal document flow instead of
// each guessing an absolute top offset (independent offsets are what let the
// variable-height leaderboard collide with the battle panel in early
// builds). Everything else is an absolutely-positioned sibling of #app.
import { VideoBackground } from './VideoBackground';
import { LiveOverlay, GoalBar, FollowerGoalBar, LeaderboardPanel, BalanceBadge, BattlePanel, Watermark } from './TopHud';
import { PollSticker, TapZoneRehearsalOverlay } from './Overlays';
import { HeartsLayer, GiftsLayer, ConfettiLayer, DonationLayer } from './EffectLayers';
import { CommentsFeed } from './CommentsFeed';
import { SupportRow, BottomBar } from './BottomChrome';
import { StatusToast, FollowToast, JoinToast } from './Toasts';

export function StreamView(): JSX.Element {
  return (
    <React.Fragment>
      <VideoBackground />
      <div id="topChrome">
        <LiveOverlay />
        <GoalBar />
        <FollowerGoalBar />
        <div id="statsRow">
          <LeaderboardPanel />
          <BalanceBadge />
        </div>
        <BattlePanel />
        <PollSticker />
      </div>
      <Watermark />
      <HeartsLayer />
      <GiftsLayer />
      <ConfettiLayer />
      <DonationLayer />
      <CommentsFeed />
      <SupportRow />
      <BottomBar />
      <StatusToast />
      <FollowToast />
      <JoinToast />
      <TapZoneRehearsalOverlay />
    </React.Fragment>
  );
}
