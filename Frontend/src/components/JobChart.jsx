import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import dayjs from 'dayjs';
const getJobsCountByDate = (jobs) => {

    const counts = {};

    jobs.forEach(job => {
        const date = dayjs(job.createdAt).format('YYYY-MM-DD');

        counts[date] = (counts[date] || 0) + 1;
    });

    // Convert to array for chart
    return Object.entries(counts).map(([date, count]) => ({ date, count }));
};

const JobsChart = ({ jobs }) => {
    const data = getJobsCountByDate(jobs); // use the function above

    return (
        <div className="w-full h-80 bg-white p-6 rounded-md shadow-sm transition-all duration-300 transform  ">
            <h2 className="text-2xl font-bold text-gray-800 mb-6 tracking-wide animate-fade-in">
                📊 Jobs Created Per Day
            </h2>
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data}>
                    <CartesianGrid vertical={false} />
                    <XAxis
                        dataKey="date"
                        tick={{ fontSize: 12, fill: '#4f46e5' }}
                        axisLine={{ stroke: '#a78bfa' }}
                        tickLine={false}
                    />
                    <YAxis
                        tick={{ fontSize: 12, fill: '#4f46e5' }}
                        axisLine={{ stroke: '#a78bfa' }}
                        tickLine={false}
                    />
                    <Tooltip
                        contentStyle={{ backgroundColor: '#f3f4f6', borderRadius: '12px', border: 'none' }}
                        labelStyle={{ color: '#4f46e5', fontWeight: 'bold' }}
                    />
                    <Bar
                        dataKey="count"
                        fill="#1D4ED8"
                        radius={[8, 8, 0, 0]}
                        animationDuration={1000}
                    />
                </BarChart>
            </ResponsiveContainer>
        </div>

    );
};

export default JobsChart;
