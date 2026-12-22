import { createContext, useContext, useEffect, useReducer, type Dispatch, type ReactNode } from 'react'
import { initialState, loadState, reducer, saveState, type Action, type StoreState } from './store'

const StateContext = createContext<StoreState>(initialState)
const DispatchContext = createContext<Dispatch<Action>>(() => {})

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadState)
  useEffect(() => saveState(state), [state])
  return (
    <StateContext value={state}>
      <DispatchContext value={dispatch}>{children}</DispatchContext>
    </StateContext>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useStore = () => useContext(StateContext)
// eslint-disable-next-line react-refresh/only-export-components
export const useDispatch = () => useContext(DispatchContext)
