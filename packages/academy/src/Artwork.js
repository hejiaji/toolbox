import React from 'react';
import { picture } from './pictures';

export { Icon, Avatar, Logo, ActivityArt } from './art';
export { Cast } from './cast';
export { Train } from './train';

// The SVG fragments are fixed paths and gradients from the local alphabet drawings.
export const Picture = React.memo(function Picture({ letter }) {
    return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" aria-hidden="true"
        strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: picture(letter) }}/>;
});
