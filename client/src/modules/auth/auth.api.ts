import { api } from "../../libs/api";

export type User = {
    userId: string,
    firstName: string,
    lastName: string,
    username: string,
}

export type RegisterUserInput = {
    firstName: string
    lastName: string
    username: string
    password: string
    confirmPassword: string
}

export async function registerUser(
    data: RegisterUserInput
){
    if(data.password !== data.confirmPassword){
        throw new Error('Passwords do not match')
    }

    return api<{
        message: string
        user: User
    }>('/auth/register', {
        method: 'POST',
        body: {
            firstName: data.firstName,
            lastName: data.lastName,
            username: data.username,
            password: data.password
        }
    })
}

export async function getCurrentUser(){
    return api<{ user: User }>('/auth/me')
}

export async function logoutUser(){
    return api<{ message: string }>('/auth/logout', {
        method: 'POST'
    })
}

export async function loginUser(
    data: {
        username: string
        password: string
    }
){
    return api<{
        user: User
    }>('/auth/login', {
        method: 'POST',
        body: data
    })
}
