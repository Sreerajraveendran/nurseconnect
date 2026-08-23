import React from 'react';
import './Loadbutton.css'; // import the CSS

const Loadbutton = ({ onClick }) => {
    return (
        <button className="card-int__button" onClick={onClick}>Show</button>
    );
};

export default Loadbutton;
