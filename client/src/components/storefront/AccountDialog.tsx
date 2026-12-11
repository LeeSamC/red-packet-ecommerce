import {useState, type SyntheticEvent} from 'react'
import {LockKeyhole} from 'lucide-react'
import {useLoginUser, useRegisterUser} from '../../modules/auth/hooks/useAuth'
import ShopDialog from './ShopDialog'

export default function AccountDialog({onClose}: {onClose: () => void}){
    const [register, setRegister] = useState(false)
    const login = useLoginUser()
    const registration = useRegisterUser()
    const mutation = register ? registration : login

    async function submit(event: SyntheticEvent<HTMLFormElement>){
        event.preventDefault()
        const values = new FormData(event.currentTarget)
        const value = (key: string) => String(values.get(key) ?? '')

        try{
            if(register){
                await registration.mutateAsync({
                    firstName: value('firstName').trim(), lastName: value('lastName').trim(),
                    username: value('username').trim(), password: value('password'), confirmPassword: value('confirmPassword')
                })
            }else{
                await login.mutateAsync({username: value('username').trim(), password: value('password')})
            }
            onClose()
        }catch{
            // The mutation supplies the error displayed below the form.
        }
    }

    return (
        <ShopDialog title={register ? 'Make yourself at home.' : 'Welcome back.'} onClose={onClose}>
            <p className='shop-dialog-intro'>{register ? 'Create an account to save your cart and start shopping.' : 'Sign in to pick up where you left off.'}</p>
            <form className='shop-account-form' onSubmit={submit}>
                {register && <div className='shop-form-row'>
                    <label>First name<input name='firstName' autoComplete='given-name' required maxLength={40} /></label>
                    <label>Last name<input name='lastName' autoComplete='family-name' required maxLength={50} /></label>
                </div>}
                <label>Username<input name='username' autoComplete='username' required minLength={register ? 3 : 1} maxLength={50} /></label>
                <label>Password<input name='password' type='password' autoComplete={register ? 'new-password' : 'current-password'} required minLength={register ? 8 : 1} maxLength={124} /></label>
                {register && <label>Confirm password<input name='confirmPassword' type='password' autoComplete='new-password' required minLength={8} maxLength={124} /></label>}
                {mutation.isError && <p role='alert' className='shop-error'>{mutation.error instanceof TypeError ? 'We could not connect. Please try again.' : mutation.error.message}</p>}
                <button className='shop-button shop-button-dark' disabled={mutation.isPending}>{mutation.isPending ? 'Please wait…' : register ? 'Create account' : 'Sign in'}</button>
            </form>
            <p className='shop-account-switch'>{register ? 'Already have an account?' : 'New to Red Packet?'} <button type='button' disabled={mutation.isPending} onClick={() => {setRegister(!register); login.reset(); registration.reset()}}>{register ? 'Sign in' : 'Create an account'}</button></p>
            <p className='shop-secure-note'><LockKeyhole size={14} aria-hidden='true' /> Your cart stays with your account.</p>
        </ShopDialog>
    )
}
