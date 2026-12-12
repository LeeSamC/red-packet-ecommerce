import AuthForm from '../components/AuthForm'
import AuthLayout from '../components/AuthLayout'

export default function Register(){
    return <AuthLayout mode='register'><AuthForm mode='register' /></AuthLayout>
}
