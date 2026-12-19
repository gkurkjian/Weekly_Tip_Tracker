import LoginForm from "../components/LoginForm";

export const metadata = {
  title: "Manager sign in · Weekly Tips",
};

export default function ManagerLoginPage() {
  return (
    <main>
      <LoginForm
        role="manager"
        eyebrow="George's Weekly Tips"
        title="Manager sign in"
        //hint="Enter the manager password once. This PC will remember it for a year."
      />
    </main>
  );
}
