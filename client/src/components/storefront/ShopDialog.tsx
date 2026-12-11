import {useEffect, useId, useRef, type ReactNode} from 'react'
import {X} from 'lucide-react'

export default function ShopDialog({title, onClose, children, drawer = false}: {
    title: string
    onClose: () => void
    children: ReactNode
    drawer?: boolean
}){
    const dialog = useRef<HTMLDialogElement>(null)
    const titleId = useId()

    useEffect(() => {
        const element = dialog.current
        element?.showModal()
        return () => element?.close()
    }, [])

    return (
        <dialog
            ref={dialog}
            className={`shop-dialog${drawer ? ' shop-drawer' : ''}`}
            aria-labelledby={titleId}
            onCancel={event => {event.preventDefault(); onClose()}}
            onClick={event => {
                if(event.target === event.currentTarget){
                    const bounds = event.currentTarget.getBoundingClientRect()
                    if(event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) onClose()
                }
            }}
        >
            <div className='shop-dialog-heading'>
                <h2 id={titleId}>{title}</h2>
                <button type='button' className='shop-icon-button' aria-label='Close dialog' onClick={onClose}><X size={22} /></button>
            </div>
            {children}
        </dialog>
    )
}
