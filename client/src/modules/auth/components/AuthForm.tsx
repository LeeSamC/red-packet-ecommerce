import {useId, useState, type SyntheticEvent} from 'react'
import {ArrowRight, Eye, EyeOff, LoaderCircle} from 'lucide-react'
import {ApiError} from '../../../libs/api'
import {useLoginUser, useRegisterUser} from '../hooks/useAuth'

function PasswordField({confirm = false, registering}: {confirm?: boolean; registering: boolean}){
    const id = useId()
    const [visible, setVisible] = useState(false)
    const label = confirm ? 'Confirm password' : 'Password'

    return (
        <div className='auth-field'>
            <label htmlFor={id}>{label}</label>
            <div className='auth-password'>
                <input id={id} name={confirm ? 'confirmPassword' : 'password'} type={visible ? 'text' : 'password'} autoComplete={registering ? 'new-password' : 'current-password'} required minLength={registering ? 8 : 1} maxLength={registering ? 124 : undefined} aria-describedby={registering && !confirm ? `${id}-hint` : undefined} />
                <button type='button' aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`} aria-pressed={visible} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={18} aria-hidden='true' /> : <Eye size={18} aria-hidden='true' />}</button>
            </div>
            {registering && !confirm && <p id={`${id}-hint`} className='auth-field-hint'>Use between 8 and 124 characters.</p>}
        </div>
    )
}

export default function AuthForm({mode}: {mode: 'login' | 'register'}){
    const id = useId()
    const registering = mode === 'register'
    const login = useLoginUser()
    const registration = useRegisterUser()
    const mutation = registering ? registration : login
    let errorMessage = 'We couldn’t connect. Please try again in a moment.'

    if(mutation.error instanceof ApiError){
        if(mutation.error.status === 401 || mutation.error.status === 409){
            errorMessage = registering ? 'That username is already taken. Please choose another.' : 'The username or password is incorrect. Please try again.'
        }else if(mutation.error.status === 429){
            errorMessage = 'Too many attempts. Please wait a few minutes and try again.'
        }else if(mutation.error.status === 400){
            errorMessage = 'Please check your details and try again.'
        }
    }

    async function submit(event: SyntheticEvent<HTMLFormElement>){
        event.preventDefault()
        if(mutation.isPending) return
        const form = event.currentTarget
        const values = new FormData(form)
        const value = (key: string) => String(values.get(key) ?? '')

        for(const name of registering ? ['firstName', 'lastName', 'username'] : ['username']){
            const field = form.elements.namedItem(name) as HTMLInputElement
            const minimum = name === 'username' && registering ? 3 : 1
            if(value(name).trim().length < minimum){
                field.setCustomValidity(minimum === 3 ? 'Use at least 3 characters for your username.' : 'Please fill out this field.')
                field.reportValidity()
                return
            }
        }

        if(registering && value('password') !== value('confirmPassword')){
            const field = form.elements.namedItem('confirmPassword') as HTMLInputElement
            field.setCustomValidity('Passwords do not match. Please enter the same password.')
            field.reportValidity()
            return
        }

        try{
            if(registering){
                await registration.mutateAsync({firstName: value('firstName').trim(), lastName: value('lastName').trim(), username: value('username').trim(), password: value('password'), confirmPassword: value('confirmPassword')})
            }else{
                await login.mutateAsync({username: value('username').trim(), password: value('password')})
            }
            // AuthLayout redirects when the existing auth store receives the user.
        }catch{
            // The mutation exposes the error for the alert below.
        }
    }

    return (
        <form className='auth-form' onSubmit={submit} aria-busy={mutation.isPending} onInput={event => {
            // Recheck cross-field validation when either password changes.
            for(const field of Array.from(event.currentTarget.elements)){
                if(field instanceof HTMLInputElement) field.setCustomValidity('')
            }
            if(mutation.isError) mutation.reset()
        }}>
            <fieldset disabled={mutation.isPending}>
                <legend className='shop-sr-only'>{registering ? 'Create your account' : 'Sign in details'}</legend>
                {registering && <div className='auth-name-row'>
                    <div className='auth-field'><label htmlFor={`${id}-first`}>First name</label><input id={`${id}-first`} name='firstName' autoComplete='given-name' required maxLength={40} /></div>
                    <div className='auth-field'><label htmlFor={`${id}-last`}>Last name</label><input id={`${id}-last`} name='lastName' autoComplete='family-name' required maxLength={50} /></div>
                </div>}
                <div className='auth-field'><label htmlFor={`${id}-username`}>Username</label><input id={`${id}-username`} name='username' autoComplete='username' autoCapitalize='none' spellCheck={false} required minLength={registering ? 3 : 1} maxLength={registering ? 50 : undefined} aria-describedby={registering ? `${id}-username-hint` : undefined} />{registering && <p id={`${id}-username-hint`} className='auth-field-hint'>Choose a username between 3 and 50 characters.</p>}</div>
                <PasswordField registering={registering} />
                {registering && <PasswordField confirm registering />}
                {mutation.isError && <p role='alert' className='shop-error'>{errorMessage}</p>}
                <button type='submit' className='shop-button auth-submit' disabled={mutation.isPending}>{mutation.isPending ? <><LoaderCircle className='auth-spinner' size={18} aria-hidden='true' />{registering ? 'Creating your account…' : 'Signing in…'}</> : <>{registering ? 'Create account' : 'Sign in'}<ArrowRight size={18} aria-hidden='true' /></>}</button>
            </fieldset>
        </form>
    )
}
