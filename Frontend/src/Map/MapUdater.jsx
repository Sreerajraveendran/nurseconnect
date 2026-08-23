import { useMap } from "react-leaflet";
import { useEffect } from "react";

const MapUpdater = ({ position }) => {
    const map = useMap();

    useEffect(() => {
        if (
            map &&
            Array.isArray(position) &&
            position.length === 2 &&
            position[0] !== 0 &&
            position[1] !== 0
        ) {
            console.log("Flying to position:", position);
            map.whenReady(() => {
                map.flyTo(position, 13, {
                    animate: true,
                    duration: 1.5,
                });
            });
        }
    }, [map, position]);

    return null;
};

export default MapUpdater;
