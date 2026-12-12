import AuthForm from '../components/AuthForm'
import AuthLayout from '../components/AuthLayout'

export default function Login(){
    return <AuthLayout mode='login'><AuthForm mode='login' /></AuthLayout>
}
