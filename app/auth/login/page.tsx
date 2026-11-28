import { login } from "../../actions/auth.action";
import { AuthForm } from "../../components/auth-form";

export default function MasukPage() {
  return <AuthForm mode="login" action={login} />;
}
