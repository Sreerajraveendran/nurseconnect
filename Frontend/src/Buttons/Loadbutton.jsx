import React from 'react';
// Filename is LoadButton.css - the case matters on Linux, where the previous
// './Loadbutton.css' failed to resolve even though Windows accepted it.
import './LoadButton.css';

const Loadbutton = ({ onClick }) => {
    return (
        <button className="card-int__button" onClick={onClick}>Show</button>
    );
};

export default Loadbutton;
