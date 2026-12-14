function hasUnsafeCharacters(value: string){
    return /[\\\s]/.test(value) || [...value].some(character => {
        const code = character.charCodeAt(0)
        return code < 32 || code === 127
    })
}

// Only return to a local page, and never back into the authentication flow.
export function getAuthRedirect(state: unknown): string {
    if(!state || typeof state !== 'object' || !('from' in state) || typeof state.from !== 'string') return '/'

    const from = state.from
    if(!from.startsWith('/') || from.startsWith('//') || hasUnsafeCharacters(from)) return '/'

    try{
        const base = 'https://redpacket.invalid'
        const destination = new URL(from, base)
        const pathname = decodeURIComponent(destination.pathname)

        if(destination.origin !== base || pathname.startsWith('//') || hasUnsafeCharacters(pathname) || /^\/(login|register)(\/|$)/i.test(pathname)) return '/'

        return `${destination.pathname}${destination.search}${destination.hash}`
    }catch{
        return '/'
    }
}
