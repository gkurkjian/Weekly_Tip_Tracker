import LoginForm from "../../components/LoginForm";

export const metadata = {
  title: "My stats · Weekly Tips",
};

export default function MyLoginPage() {
  return (
    <main>
      <LoginForm
        role="me"
        eyebrow="My stats"
        title="Unlock your stats"
        hint="Only you can open this page. It locks again after 30 minutes."
      />
    </main>
  );
}
