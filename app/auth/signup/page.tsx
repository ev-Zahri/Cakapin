import { signup } from "../../actions/auth.action";
import { AuthForm } from "../../components/auth-form";

export default function DaftarPage() {
  return <AuthForm mode="signup" action={signup} />;
}
