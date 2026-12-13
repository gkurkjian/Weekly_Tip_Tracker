import LockButton from "./components/LockButton";
import MineTipView from "./components/MineTipView";

// Manager's tip entry screen. proxy.js only lets people in with MANAGER_PASSWORD.
// Shows the week and its total only; stats live on /me.
// TipSheet (old manager/server grid) is still in app/components but not shown.
export default function Home() {
  return (
    <main>
      <MineTipView
        title="Tip entry"
        maxWeeksBack={4}
        toolbar={
          <LockButton
            role="manager"
            label="Manager"
            confirmText="Lock this PC? The manager password will be needed to get back in."
          />
        }
      />
    </main>
  );
}
