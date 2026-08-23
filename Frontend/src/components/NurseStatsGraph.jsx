import React, { useEffect, useState } from "react";
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    PieChart,
    Pie,
    Cell,
    ResponsiveContainer,

} from "recharts";
import { Sector } from "recharts";

const renderActiveShape = (props) => {
    const {
        cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill
    } = props;

    return (
        <Sector
            cx={cx}
            cy={cy}
            innerRadius={innerRadius}
            outerRadius={outerRadius + 10} // scaled up
            startAngle={startAngle}
            endAngle={endAngle}
            fill={fill}
            stroke="none"
            style={{ outline: "none" }}
        />
    );
};

import { useNursedata, useUserdata } from "../Zustand/zustanditems";
import dayjs from "dayjs";
import isoWeek from "dayjs/plugin/isoWeek";
dayjs.extend(isoWeek);
// Colors for Pie Chart
const COLORS = ["#EF4444", "#3B82F6", "#F59E0B"];
// Red, bright blue, and amber/gold

const DashboardCharts = () => {
    const fetchusers = useUserdata((state) => state.fetchusers)
    useEffect(() => {
        fetchusers()
    }, [fetchusers])
    const [activeIndex, setActiveIndex] = useState(null);
    const { nursecount, totalNurses, fetchallnurse, allNurses } = useNursedata()
    const { usercount, totalusers, allUsers, totalhospitals, hospitalcount } = useUserdata()
    useEffect(() => {
        fetchallnurse()
    }, [fetchallnurse])
    useEffect(() => {
        usercount(), nursecount(), hospitalcount()

    }, [usercount, nursecount, hospitalcount])

    const getLineDataFromNurses = (nurses, users, hospitals) => {
        const weeks = {};

        function getWeekLabel(date) {
            const d = dayjs(date);
            const weekOfMonth = d.isoWeek() - d.startOf('month').isoWeek() + 1;
            const month = d.format('MMM');
            return `${month} - Week ${weekOfMonth}`;
        }

        function getWeekStartDate(date) {
            // Get the start date of the isoWeek for sorting
            return dayjs(date).startOf('isoWeek').toDate().getTime();
        }

        nurses.forEach((nurse) => {
            const weekLabel = getWeekLabel(nurse.createdAt);
            const weekStart = getWeekStartDate(nurse.createdAt);

            if (!weeks[weekLabel]) {
                weeks[weekLabel] = {
                    name: weekLabel,
                    nurses: 0,
                    hospitalsSet: new Set(),
                    users: 0,
                    weekStart,
                };
            }

            weeks[weekLabel].nurses += 1;
            weeks[weekLabel].hospitalsSet.add(nurse.location);
        });

        users.forEach((user) => {
            const weekLabel = getWeekLabel(user.createdAt);
            const weekStart = getWeekStartDate(user.createdAt);

            if (!weeks[weekLabel]) {
                weeks[weekLabel] = {
                    name: weekLabel,
                    nurses: 0,
                    hospitalsSet: new Set(),
                    users: 0,
                    weekStart,
                };
            }

            weeks[weekLabel].users += 1;
        });
        hospitals.forEach((hospital) => {
            const weekLabel = getWeekLabel(hospital.createdAt);
            const weekStart = getWeekStartDate(hospital.createdAt);

            if (!weeks[weekLabel]) {
                weeks[weekLabel] = {
                    name: weekLabel,
                    nurses: 0,
                    hospitalsSet: new Set(),
                    users: 0,
                    weekStart,
                };
            }

            weeks[weekLabel].users += 1;
        });

        return Object.values(weeks)
            .sort((a, b) => a.weekStart - b.weekStart)
            .map(({ name, nurses, hospitalsSet, users }) => ({
                name,
                nurses,
                hospitals: hospitalsSet.size,
                users,
            }));
    };




    const userList = allUsers?.data?.filter(user => user.role === 'user') || [];

    const hospitalList = allUsers?.data?.filter(user => user.role === 'hospital' || []) || [];
    const lineData = getLineDataFromNurses(allNurses, userList, hospitalList);


    const nurseCount = totalNurses;
    const hospitalCount = totalhospitals;
    const userCount = totalusers;

    const pieData = [
        { name: "Nurses", value: nurseCount },
        { name: "Hospitals", value: hospitalCount },
        { name: "Users", value: userCount },
    ];

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full px-4 py-6">
            {/* Line Chart */}
            <div className="w-full h-[24rem] p-4 bg-white rounded-xl shadow-md">
                <h2 className="text-xl font-semibold mb-4">📈 Platform Growth Over Time</h2>
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={lineData} margin={{ top: 10, right: 30, left: 0, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis allowDecimals={false} />
                        <Tooltip />
                        <Legend />
                        <Line type="monotone" dataKey="nurses" stroke="#4F46E5" strokeWidth={2} dot={{ r: 4 }} />
                        <Line type="monotone" dataKey="hospitals" stroke="#10B981" strokeWidth={2} dot={{ r: 4 }} />
                        <Line type="monotone" dataKey="users" stroke="#F59E0B" strokeWidth={2} dot={{ r: 4 }} />
                    </LineChart>
                </ResponsiveContainer>
            </div>

            {/* Pie Chart */}
            <div className="w-full h-[24rem] p-6 bg-white rounded-2xl shadow-md">
                <h2 className="text-xl font-bold text-gray-800 mb-6 text-center">📊 User Distribution</h2>

                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie
                            data={pieData}
                            cx="50%"
                            cy="50%"
                            labelLine={false}
                            label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                            outerRadius={100}
                            dataKey="value"
                            activeIndex={activeIndex}
                            stroke="none"
                            activeShape={renderActiveShape}
                            onMouseEnter={(_, index) => setActiveIndex(index)}
                            onMouseLeave={() => setActiveIndex(null)}
                        >
                            {pieData.map((entry, index) => (
                                <Cell
                                    key={`cell-${index}`}
                                    fill={COLORS[index % COLORS.length]}
                                />


                            ))}
                        </Pie>
                        <Tooltip
                            contentStyle={{ backgroundColor: "#fff", borderRadius: "0.5rem", border: "1px solid #e5e7eb" }}
                            formatter={(value, name) => [`${value}`, name]}
                        />
                        <Legend verticalAlign="bottom" iconType="circle" />
                    </PieChart>
                </ResponsiveContainer>


            </div>
        </div>
    );
};

export default DashboardCharts;
