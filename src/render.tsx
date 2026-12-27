import { renderToString } from 'react-dom/server'
import { App } from './App'
export { routes, studio, authored, validStory } from './content'
export const render = (path: string) => renderToString(<App path={path} />)
