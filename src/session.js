import { createContext, useContext } from 'react'

/** { me, setMe }. 로그인한 화면에서만 쓴다. */
export const SessionContext = createContext(null)
export const useSession = () => useContext(SessionContext)
