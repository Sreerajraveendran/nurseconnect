import React from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Stars, Text } from '@react-three/drei';

function AnimatedSphere() {
    return (
        <mesh rotation={[0, 0, 0]}>
            <sphereGeometry args={[1.5, 64, 64]} />
            <meshStandardMaterial color="#3b82f6" wireframe />
        </mesh>
    );
}

function Crystal() {
    return (
        <mesh position={[0, 2, 0]}>
            <icosahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color="#14b8a6" wireframe />
        </mesh>

    );
}

const Landing = () => {
    return (
        <div className="relative h-screen w-full overflow-hidden bg-black">
            <Canvas camera={{ position: [0, 0, 5] }}>
                <ambientLight intensity={0.5} />
                <pointLight position={[5, 5, 5]} />
                <Stars />
                <AnimatedSphere />

                <OrbitControls enableZoom={false} autoRotate />

            </Canvas>


            <div className="absolute inset-0 flex flex-col justify-center items-center text-white bg-black/60">
                <h1 className="text-5xl md:text-7xl font-bold mb-4">Nurse Connect</h1>
                <p className="text-lg md:text-2xl mb-6 max-w-xl text-center">
                    Connects nurses to hospitals. Flexible shifts. Verified jobs. Instant booking.
                </p>
                <div className="flex gap-4">
                    <button className="px-6 py-3 bg-blue-600 rounded-lg hover:bg-blue-700 text-white font-semibold">
                        Find Shifts
                    </button>
                    <button className="px-6 py-3 bg-gray-700 rounded-lg hover:bg-gray-800 text-white font-semibold">
                        Join as Hospital
                    </button>
                </div>

            </div>
        </div>
    );
};

export default Landing;
