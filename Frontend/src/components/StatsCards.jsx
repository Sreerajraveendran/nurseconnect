import { User, Hospital, Users } from 'lucide-react';

const StatsCards = ({ nursesCount, hospitalsCount, usersCount }) => {
    const stats = [
        {
            title: 'Nurses',
            value: nursesCount,
            icon: <User className="text-blue-600 w-6 h-6" />,
        },
        {
            title: 'Hospitals',
            value: hospitalsCount,
            icon: <Hospital className="text-green-600 w-6 h-6" />,
        },
        {
            title: 'Users',
            value: usersCount,
            icon: <Users className="text-purple-600 w-6 h-6" />,
        },
    ];

    return (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-10">
            {stats.map((stat, idx) => (
                <div
                    key={idx}
                    className="flex items-center justify-between p-6 max-sm:w-40 h-48 bg-gradient-to-r from-blue-500 to-blue-700 shadow-md rounded-2xl border"
                >
                    <div className="flex items-center space-x-2  after:">
                        <div className="bg-gray-100 p-3 rounded-full">
                            {stat.icon}
                        </div>
                        <div>
                            <h4 className="text-sm text-white">{stat.title}</h4>
                            <p className="text-4xl text-white font-bold">{stat.value}</p>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
};

export default StatsCards;
