import LockButton from "../components/LockButton";
import MyStatsView from "../components/MyStatsView";

// Your stats. proxy.js only lets you in with MY_PASSWORD.
export const metadata = {
  title: "My stats · Weekly Tips",
};

export default function MyStatsPage() {
  return (
    <main>
      <MyStatsView toolbar={<LockButton role="me" label="My stats" />} />
    </main>
  );
}
